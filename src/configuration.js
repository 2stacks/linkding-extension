import { getStorageItem, setStorageItem } from "./browser";

const CONFIG_KEY = "ld_ext_config";
const DEFAULTS = {
  baseUrl: "",
  token: "",
  default_tags: "",
  useBrowserMetadata: false,
  runSinglefile: false,
  precacheEnabled: false,
  closeAddBookmarkWindowOnSave: false,
  closeAddBookmarkWindowOnSaveMs: 500,
  customHeaders: [],
};

// Headers that the extension sets itself, and that custom headers must not
// override, as doing so would break API authentication or request parsing
const RESERVED_HEADER_NAMES = ["authorization", "content-type"];

// Valid header name characters, see https://datatracker.ietf.org/doc/html/rfc7230#section-3.2
const HEADER_NAME_PATTERN = /^[A-Za-z0-9!#$%&'*+\-.^_`|~]+$/;

export async function getConfiguration() {
  const configJson = await getStorageItem(CONFIG_KEY);
  const config = configJson ? JSON.parse(configJson) : {};
  return {
    ...DEFAULTS,
    ...config,
  };
}

export async function saveConfiguration(config) {
  const configJson = JSON.stringify(config);
  await setStorageItem(CONFIG_KEY, configJson);
}

export function isConfigurationComplete(config) {
  return config.baseUrl && config.token;
}

export function isReservedHeaderName(name) {
  return RESERVED_HEADER_NAMES.includes((name || "").trim().toLowerCase());
}

export function isValidHeaderName(name) {
  return HEADER_NAME_PATTERN.test((name || "").trim());
}

export function isValidHeaderValue(value) {
  // Reject characters that would allow splitting the request
  return !/[\r\n\0]/.test(value || "");
}

/**
 * Returns the configured custom headers as a plain object, skipping entries
 * that are incomplete, malformed, or would override a reserved header. Invalid
 * entries are dropped rather than passed on, as fetch throws on malformed
 * headers, which would otherwise break every request the extension makes.
 */
export function getCustomHeaders(config) {
  const customHeaders = (config && config.customHeaders) || [];

  return customHeaders.reduce((headers, header) => {
    const name = (header && header.name ? header.name : "").trim();
    const value = (header && header.value ? header.value : "").trim();

    if (
      name &&
      value &&
      isValidHeaderName(name) &&
      isValidHeaderValue(value) &&
      !isReservedHeaderName(name)
    ) {
      headers[name] = value;
    }

    return headers;
  }, {});
}
