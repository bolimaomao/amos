'use strict';

const DEFAULTS = Object.freeze({
  maxFinalFileBytes: 58_000_000_000,
  safetyReserveRatio: 0.05,
  audioBitrateBps: 2_304_000,
  containerOverheadRatio: 0.01
});

function assertPositiveFinite(name, value) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive finite number`);
  }
}

function estimateExportBytes({ durationSeconds, videoBitrateBps, audioBitrateBps = DEFAULTS.audioBitrateBps, containerOverheadRatio = DEFAULTS.containerOverheadRatio }) {
  assertPositiveFinite('durationSeconds', durationSeconds);
  assertPositiveFinite('videoBitrateBps', videoBitrateBps);
  assertPositiveFinite('audioBitrateBps', audioBitrateBps);
  if (!Number.isFinite(containerOverheadRatio) || containerOverheadRatio < 0 || containerOverheadRatio >= 1) {
    throw new TypeError('containerOverheadRatio must be between 0 (inclusive) and 1 (exclusive)');
  }
  const payloadBytes = ((videoBitrateBps + audioBitrateBps) * durationSeconds) / 8;
  return Math.ceil(payloadBytes * (1 + containerOverheadRatio));
}

function calculateVideoBitrateBudget({
  durationSeconds,
  maxFinalFileBytes = DEFAULTS.maxFinalFileBytes,
  audioBitrateBps = DEFAULTS.audioBitrateBps,
  safetyReserveRatio = DEFAULTS.safetyReserveRatio,
  containerOverheadRatio = DEFAULTS.containerOverheadRatio
}) {
  assertPositiveFinite('durationSeconds', durationSeconds);
  assertPositiveFinite('maxFinalFileBytes', maxFinalFileBytes);
  assertPositiveFinite('audioBitrateBps', audioBitrateBps);
  if (!Number.isFinite(safetyReserveRatio) || safetyReserveRatio < 0 || safetyReserveRatio >= 1) {
    throw new TypeError('safetyReserveRatio must be between 0 (inclusive) and 1 (exclusive)');
  }
  if (!Number.isFinite(containerOverheadRatio) || containerOverheadRatio < 0 || containerOverheadRatio >= 1) {
    throw new TypeError('containerOverheadRatio must be between 0 (inclusive) and 1 (exclusive)');
  }

  const usableBytes = maxFinalFileBytes * (1 - safetyReserveRatio);
  const usablePayloadBytes = usableBytes / (1 + containerOverheadRatio);
  const totalBitrateBps = (usablePayloadBytes * 8) / durationSeconds;
  const videoBitrateBps = Math.floor(totalBitrateBps - audioBitrateBps);

  if (videoBitrateBps <= 0) {
    throw new RangeError('The output-size budget is too small for the requested duration and audio bitrate');
  }

  return {
    videoBitrateBps,
    audioBitrateBps,
    estimatedFinalBytes: estimateExportBytes({
      durationSeconds,
      videoBitrateBps,
      audioBitrateBps,
      containerOverheadRatio
    }),
    maxFinalFileBytes,
    safetyReserveRatio,
    containerOverheadRatio
  };
}

function assertFinalFileWithinBudget(actualBytes, maxFinalFileBytes = DEFAULTS.maxFinalFileBytes) {
  assertPositiveFinite('actualBytes', actualBytes);
  assertPositiveFinite('maxFinalFileBytes', maxFinalFileBytes);
  if (actualBytes > maxFinalFileBytes) {
    const error = new RangeError(`Final export exceeds the configured size limit: ${actualBytes} > ${maxFinalFileBytes} bytes`);
    error.code = 'AMOS_FINAL_SIZE_LIMIT_EXCEEDED';
    throw error;
  }
  return true;
}

module.exports = {
  DEFAULTS,
  estimateExportBytes,
  calculateVideoBitrateBudget,
  assertFinalFileWithinBudget
};
