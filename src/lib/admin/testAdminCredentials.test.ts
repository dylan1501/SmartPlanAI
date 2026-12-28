import { describe, expect, it } from 'vitest';
import {
  TEST_ADMIN_PASSWORD, TEST_ADMIN_USERNAME, isTestAdminLoginEnabled, isValidTestAdminCredential,
} from './testAdminCredentials';

describe('isTestAdminLoginEnabled', () => {
  it('bật khi chạy dev server', () => {
    expect(isTestAdminLoginEnabled({ DEV: true })).toBe(true);
  });

  it('bật ở bản build khi cờ VITE_ENABLE_TEST_ADMIN_LOGIN = "true"', () => {
    expect(isTestAdminLoginEnabled({ DEV: false, VITE_ENABLE_TEST_ADMIN_LOGIN: 'true' })).toBe(true);
  });

  it('tắt ở bản production khi thiếu cờ', () => {
    expect(isTestAdminLoginEnabled({ DEV: false })).toBe(false);
    expect(isTestAdminLoginEnabled({})).toBe(false);
  });

  it('chỉ nhận đúng chuỗi "true"', () => {
    for (const value of ['', 'false', '1', 'TRUE', 'True', 'yes', ' true']) {
      expect(isTestAdminLoginEnabled({ DEV: false, VITE_ENABLE_TEST_ADMIN_LOGIN: value })).toBe(false);
    }
  });
});

describe('isValidTestAdminCredential', () => {
  it('nhận đúng admin / 123456', () => {
    expect(TEST_ADMIN_USERNAME).toBe('admin');
    expect(TEST_ADMIN_PASSWORD).toBe('123456');
    expect(isValidTestAdminCredential('admin', '123456')).toBe(true);
  });

  it('từ chối sai tên, sai mật khẩu hoặc để trống', () => {
    expect(isValidTestAdminCredential('admin', '1234567')).toBe(false);
    expect(isValidTestAdminCredential('admin', '')).toBe(false);
    expect(isValidTestAdminCredential('root', '123456')).toBe(false);
    expect(isValidTestAdminCredential('', '')).toBe(false);
  });

  it('so khớp chính xác: phân biệt hoa thường, không cắt khoảng trắng', () => {
    expect(isValidTestAdminCredential('Admin', '123456')).toBe(false);
    expect(isValidTestAdminCredential(' admin', '123456')).toBe(false);
    expect(isValidTestAdminCredential('admin', '123456 ')).toBe(false);
  });
});
