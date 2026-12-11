import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockBaseApi } = vi.hoisted(() => ({ mockBaseApi: vi.fn() }));

vi.mock('../utils/ApiUtils', () => ({ default: mockBaseApi }));

import { getEvidenceFile } from './assessmentServices.jsx';

beforeEach(() => { mockBaseApi.mockReset().mockResolvedValue({ data: new Blob() }); });

describe('getEvidenceFile - evidence.url validation', () => {
  it('fetches a plain root-relative evidence path through the fixed image origin', async () => {
    await getEvidenceFile('/evidence/42/file.jpg');

    expect(mockBaseApi).toHaveBeenCalledWith(
      `${import.meta.env.VITE_IMAGE_BASE_URL}/evidence/42/file.jpg`, 'GET', null, null, 'blob'
    );
  });

  it('rejects a URL beginning with "@" instead of requesting it (userinfo bypass of the fixed origin)', async () => {
    // "@" concatenated straight onto the fixed origin turns the origin into URL userinfo,
    // so "https://<image-host>" + "@evil.example/x" resolves to https://evil.example/x.
    await expect(getEvidenceFile('@evil.example/capture/token')).rejects.toThrow();

    expect(mockBaseApi).not.toHaveBeenCalled();
  });

  it('rejects a protocol-relative ("//") URL instead of requesting it', async () => {
    await expect(getEvidenceFile('//evil.example/capture')).rejects.toThrow();

    expect(mockBaseApi).not.toHaveBeenCalled();
  });

  it('rejects a scheme-bearing absolute URL instead of requesting it', async () => {
    await expect(getEvidenceFile('https://evil.example/capture')).rejects.toThrow();

    expect(mockBaseApi).not.toHaveBeenCalled();
  });
});
