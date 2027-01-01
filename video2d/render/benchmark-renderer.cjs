#!/usr/bin/env node
'use strict';

// Usage: node video2d/render/benchmark-renderer.cjs campaign.json [capture-seconds]
// Measures 4K Canvas drawing, real-time MediaRecorder capture, browser memory,
// WebGL renderer identity, and available FFmpeg H.264 encoders. Does not create an MP4.
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const campaignPath = path.resolve(process.argv[2] || '');
const captureSeconds = Math.max(3, Math.min(60, Number(process.argv[3] || 12)));
if (!process.argv[2] || !fs.existsSync(campaignPath)) {
  console.error('Usage: node video2d/render/benchmark-renderer.cjs campaign.json [capture-seconds]');
  process.exit(2);
}
const root = path.resolve(__dirname, '../..');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json' };
const percentile = (values, p) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a,b)=>a-b);
  return sorted[Math.min(sorted.length-1, Math.floor((sorted.length-1)*p))];
};
const round = n => Math.round(Number(n || 0) * 100) / 100;

(async () => {
  const server = http.createServer((req,res) => {
    const pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    const file = path.resolve(root,'.'+pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(file,(err,bytes)=>{
      if(err){res.writeHead(404);return res.end('Not found');}
      res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
      res.end(bytes);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
    const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2});
    const browserErrors=[];
    page.on('pageerror',e=>browserErrors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/video2d/index.html?render=1',{waitUntil:'load'});
    await page.locator('#fileInput').setInputFiles(campaignPath);
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('已载入'));
    await page.waitForFunction(()=>window.__terrainImage?.complete&&window.__terrainImage.naturalWidth===1200);
    const info=await page.evaluate(()=>({
      render:window.__amosRenderInfo(),
      browser:navigator.userAgent,
      webgl:(()=>{try{const c=document.createElement('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');if(!g)return {available:false};const ext=g.getExtension('WEBGL_debug_renderer_info');return {available:true,vendor:ext?g.getParameter(ext.UNMASKED_VENDOR_WEBGL):g.getParameter(g.VENDOR),renderer:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)};}catch(e){return {available:false,error:e.message}}})()
    }));
    if(info.render.width!==3840||info.render.height!==2160) throw new Error('Expected 3840x2160 canvas; got '+info.render.width+'x'+info.render.height);

    const drawStart=process.hrtime.bigint(),cpuStart=process.cpuUsage();
    const draw=await page.evaluate(()=>{
      window.__amosSetAutoCamera(true);
      window.__amosPerfReset();
      const frames=180,begin=performance.now();
      for(let i=0;i<frames;i++)window.__amosSetTime(1+209*i/(frames-1));
      const elapsed=performance.now()-begin;
      return {frames,elapsedMs:elapsed,draw:window.__amosPerfRead(),sampleTimes:frames};
    });
    const drawWallMs=Number(process.hrtime.bigint()-drawStart)/1e6;
    const drawCpu=process.cpuUsage(cpuStart);

    // Control run: same 4K Canvas updates and 30fps timer loop, but without
    // MediaRecorder. This separates browser scheduling/drawing from video encoding.
    const controlSeconds=Math.min(3,captureSeconds);
    const loopControl=await page.evaluate(async seconds=>{
      window.__amosPerfReset();
      const start=performance.now(),interval=1000/30;
      let frames=0,lateFrames=0;
      while(performance.now()-start<seconds*1000){
        const expected=frames*interval;
        window.__amosSetTime(1+209*Math.min(1,(frames/Math.max(1,seconds*30-1))));
        frames++;
        const elapsed=performance.now()-start;
        const wait=Math.max(0,interval-(elapsed-expected));
        if(wait===0)lateFrames++;
        await new Promise(resolve=>setTimeout(resolve,wait));
      }
      const elapsedMs=performance.now()-start;
      return {requestedSeconds:seconds,elapsedMs,frames,lateFrames,effectiveFps:frames/(elapsedMs/1000),
        averageDrawMs:window.__amosPerfRead().averageMs};
    },controlSeconds);

    const captureStart=process.hrtime.bigint(),captureCpuStart=process.cpuUsage();
    const capture=await page.evaluate(async seconds=>{
      const canvas=document.querySelector('#canvas'),stream=canvas.captureStream(0),track=stream.getVideoTracks()[0];
      if(!track||!track.requestFrame||!window.MediaRecorder)throw new Error('Manual Canvas capture / MediaRecorder unavailable');
      let chunks=0,bytes=0,recorderError=null;
      const recorder=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported('video/webm;codecs=vp8')?'video/webm;codecs=vp8':'video/webm',videoBitsPerSecond:32000000});
      recorder.ondataavailable=e=>{if(e.data&&e.data.size){chunks++;bytes+=e.data.size}};
      recorder.onerror=e=>{recorderError=e.error?.message||'MediaRecorder error'};
      recorder.start(1000);
      window.__amosPerfReset();
      const start=performance.now(),interval=1000/30;
      let frames=0,lateFrames=0;
      while(performance.now()-start<seconds*1000){
        const expected=frames*interval;
        window.__amosSetTime(1+209*Math.min(1,(frames/Math.max(1,seconds*30-1))));
        track.requestFrame();
        frames++;
        const wait=Math.max(0,interval-(performance.now()-start-expected));
        if(wait===0)lateFrames++;
        await new Promise(resolve=>setTimeout(resolve,wait));
      }
      const stopStart=performance.now();
      await new Promise(resolve=>{recorder.onstop=resolve;recorder.stop()});
      stream.getTracks().forEach(t=>t.stop());
      return {requestedSeconds:seconds,elapsedMs:performance.now()-start,frames,chunks,encodedBytes:bytes,lateFrames,recorderError,stopDrainMs:performance.now()-stopStart,draw:window.__amosPerfRead()};
    },captureSeconds);
    const captureWallMs=Number(process.hrtime.bigint()-captureStart)/1e6;
    const captureCpu=process.cpuUsage(captureCpuStart);
    const metrics=await page.evaluate(()=>({memory:performance.memory?{usedJSHeapSize:performance.memory.usedJSHeapSize,totalJSHeapSize:performance.memory.totalJSHeapSize,jsHeapSizeLimit:performance.memory.jsHeapSizeLimit}:null}));
    const pageMetrics=await page.evaluate(()=>({}));
    const ff=spawnSync('ffmpeg',['-hide_banner','-encoders'],{encoding:'utf8',timeout:15000});
    const encoderText=(ff.stdout||'')+(ff.stderr||'');
    const encoders={libx264:/\blibx264\b/.test(encoderText),h264_amf:/\bh264_amf\b/.test(encoderText),hevc_amf:/\bhevc_amf\b/.test(encoderText)};
    const report={
      generatedAt:new Date().toISOString(),
      machine:{platform:process.platform,release:os.release(),arch:os.arch(),cpus:os.cpus().length,totalMemoryBytes:os.totalmem(),freeMemoryBytes:os.freemem()},
      browser:{userAgent:info.browser,webgl:{...info.webgl,probeNote:'Independent WebGL context probe; this does not identify the Canvas 2D renderer or prove whether Canvas 2D uses hardware acceleration.'}},
      canvas:info.render,
      pureDraw:{...draw,wallMs:round(drawWallMs),cpuMs:round((drawCpu.user+drawCpu.system)/1000),effectiveFps:round(draw.frames/(draw.elapsedMs/1000)),averageDrawMs:round(draw.draw.averageMs),p95DrawMs:round(percentile(draw.draw.samples||[],.95)),maxDrawMs:round(draw.draw.maxMs),drawSamples:draw.draw.samples?.length||0},
      realtimeCapture:{...capture,wallMs:round(captureWallMs),cpuMs:round((captureCpu.user+captureCpu.system)/1000),effectiveFps:round(capture.frames/(capture.elapsedMs/1000)),averageDrawMs:round(capture.draw.averageMs),maxDrawMs:round(capture.draw.maxMs),p95DrawMs:round(percentile(capture.draw.samples||[],.95)),drawSamples:capture.draw.samples?.length||0,lateFramePercent:round(capture.lateFrames/Math.max(1,capture.frames)*100)},
      captureLoopControl:{...loopControl,effectiveFps:round(loopControl.effectiveFps),averageDrawMs:round(loopControl.averageDrawMs),lateFramePercent:round(loopControl.lateFrames/Math.max(1,loopControl.frames)*100)},
      browserMemory:metrics.memory,
      ffmpeg:{available:ff.status===0,encoders},
      browserErrors
    };
    const output=path.resolve(process.cwd(),'video2d-performance-report.json');
    fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
    console.log('\n=== AMOS 4K renderer diagnostic ===');
    console.log('Canvas:',report.canvas.width+'x'+report.canvas.height,'| units:',report.canvas.units,'| shots:',report.canvas.shotCount);
    console.log('WebGL renderer:',info.webgl.renderer||'not reported');
    console.log('Pure draw:',report.pureDraw.effectiveFps,'fps | avg draw',report.pureDraw.averageDrawMs,'ms | max',report.pureDraw.maxDrawMs,'ms');
    console.log('Canvas loop control (no recorder):',report.captureLoopControl.effectiveFps,'fps | late frames',report.captureLoopControl.lateFramePercent+'%');
    console.log('Realtime capture:',report.realtimeCapture.effectiveFps,'fps | avg draw',report.realtimeCapture.averageDrawMs,'ms | late frames',report.realtimeCapture.lateFramePercent+'%');
    console.log('Capture data:',report.realtimeCapture.encodedBytes,'bytes in',report.realtimeCapture.chunks,'chunks; file writing/Base64 transfer intentionally excluded');
    console.log('FFmpeg encoders:',JSON.stringify(encoders));
    console.log('Browser JS heap:',metrics.memory?Math.round(metrics.memory.usedJSHeapSize/1048576)+' MiB':'not exposed');
    console.log('Report:',output);
    if(browserErrors.length)console.error('Browser errors:',browserErrors.join(' | '));
  } finally {
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exit(1)});
