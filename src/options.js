import { LitElement, html } from "lit";
import {
  getConfiguration,
  saveConfiguration,
  isReservedHeaderName,
  isValidHeaderName,
  isValidHeaderValue,
} from "./configuration.js";
import { LinkdingApi } from "./linkding.js";
import { icons } from "./icons";

export class Options extends LitElement {
  static properties = {
    baseUrl: { type: String, state: true },
    token: { type: String, state: true },
    default_tags: { type: String, state: true },
    unreadSelected: { type: Boolean, state: true },
    shareSelected: { type: Boolean, state: true },
    useBrowserMetadata: { type: Boolean, state: true },
    runSinglefile: { type: Boolean, state: true },
    precacheEnabled: { type: Boolean, state: true },
    closeAddBookmarkWindowOnSave: { type: Boolean, state: true },
    closeAddBookmarkWindowOnSaveMs: { type: Number, state: true },
    customHeaders: { type: Array, state: true },
    showHeaderValues: { type: Boolean, state: true },
    isSuccess: { type: Boolean, state: true },
    isError: { type: Boolean, state: true },
  };

  constructor() {
    super();
    this.baseUrl = "";
    this.token = "";
    this.default_tags = "";
    this.unreadSelected = false;
    this.shareSelected = false;
    this.useBrowserMetadata = false;
    this.runSinglefile = false;
    this.precacheEnabled = false;
    this.closeAddBookmarkWindowOnSave = false;
    this.closeAddBookmarkWindowOnSaveMs = 500;
    this.customHeaders = [];
    this.showHeaderValues = false;
    this.isSuccess = false;
    this.isError = false;
  }

  createRenderRoot() {
    return this;
  }

  firstUpdated(props) {
    super.firstUpdated(props);

    this.classList.add("options");
    this.init();
  }

  async init() {
    const config = await getConfiguration();
    this.baseUrl = config.baseUrl;
    this.token = config.token;
    this.default_tags = config.default_tags;
    this.unreadSelected = config.unreadSelected;
    this.shareSelected = config.shareSelected;
    this.useBrowserMetadata = config.useBrowserMetadata;
    this.runSinglefile = config.runSinglefile;
    this.precacheEnabled = config.precacheEnabled;
    this.closeAddBookmarkWindowOnSave = config.closeAddBookmarkWindowOnSave;
    this.closeAddBookmarkWindowOnSaveMs = config.closeAddBookmarkWindowOnSaveMs;
    this.customHeaders = (config.customHeaders || []).map((header) => ({
      name: header.name || "",
      value: header.value || "",
    }));
  }

  getHeaderError(header) {
    const name = (header.name || "").trim();
    const value = (header.value || "").trim();

    // Blank rows are ignored on save, so don't nag about them
    if (!name && !value) return "";
    if (!name) return "Enter a header name.";
    if (!isValidHeaderName(name))
      return "Header name contains invalid characters.";
    if (isReservedHeaderName(name))
      return "This header is set by the extension and can't be overridden.";
    if (!value) return "Enter a header value.";
    if (!isValidHeaderValue(value))
      return "Header value contains invalid characters.";

    return "";
  }

  hasHeaderErrors() {
    return this.customHeaders.some((header) => !!this.getHeaderError(header));
  }

  handleHeaderChange(index, property, value) {
    this.customHeaders = this.customHeaders.map((header, i) =>
      i === index ? { ...header, [property]: value } : header,
    );
  }

  handleAddHeader() {
    this.customHeaders = [...this.customHeaders, { name: "", value: "" }];
  }

  handleRemoveHeader(index) {
    this.customHeaders = this.customHeaders.filter((_, i) => i !== index);
  }

  async handleSubmit(e) {
    e.preventDefault();
    const config = {
      baseUrl: this.baseUrl,
      token: this.token,
      default_tags: this.default_tags,
      unreadSelected: this.unreadSelected,
      shareSelected: this.shareSelected,
      useBrowserMetadata: this.useBrowserMetadata,
      runSinglefile: this.runSinglefile,
      precacheEnabled: this.precacheEnabled,
      closeAddBookmarkWindowOnSave: this.closeAddBookmarkWindowOnSave,
      closeAddBookmarkWindowOnSaveMs: this.closeAddBookmarkWindowOnSaveMs,
      // Drop rows that the user left empty
      customHeaders: this.customHeaders
        .map((header) => ({
          name: (header.name || "").trim(),
          value: (header.value || "").trim(),
        }))
        .filter((header) => header.name || header.value),
    };

    const testResult = await new LinkdingApi(config).testConnection(config);

    if (testResult) {
      await saveConfiguration(config);
      // Reflect the cleaned up headers back into the form
      this.customHeaders = config.customHeaders;
      this.isError = false;
      this.isSuccess = true;
    } else {
      this.isSuccess = false;
      this.isError = true;
    }
  }

  handleInputChange(e, property) {
    this[property] =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
  }

  render() {
    return html`
      <h1 class="h6">Configuration</h1>
      <p>
        This is a companion extension for the
        <a href="https://github.com/sissbruecker/linkding">linkding</a> bookmark
        service. Before you can start using it you have to configure some basic
        settings, so that the extension can communicate with your linkding
        installation.
      </p>
      <form class="form" @submit="${this.handleSubmit}">
        <div class="form-group">
          <label class="form-label" for="input-base-url"
            >Base URL <span class="text-error">*</span></label
          >
          <input
            class="form-input"
            type="text"
            id="input-base-url"
            placeholder="https://linkding.mydomain.com"
            .value="${this.baseUrl}"
            @input="${(e) => this.handleInputChange(e, "baseUrl")}"
          />
          <div class="form-input-hint">
            The base URL of your linkding installation, <b>without</b> the
            <samp>/bookmark</samp>
            path or a trailing slash
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="input-token"
            >API Authentication Token <span class="text-error">*</span></label
          >
          <input
            class="form-input"
            type="password"
            id="input-token"
            placeholder="Token"
            .value="${this.token}"
            @input="${(e) => this.handleInputChange(e, "token")}"
          />
          <div class="form-input-hint">
            Used to authenticate against the linkding API. You can find this on
            your linkding settings page.
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Custom Headers</label>
          <div class="custom-headers">
            ${this.customHeaders.map((header, index) => {
              const error = this.getHeaderError(header);
              return html`
                <div class="custom-header">
                  <div class="custom-header-row">
                    <input
                      class="form-input ${error ? "is-error" : ""}"
                      type="text"
                      placeholder="Header name"
                      aria-label="Header name"
                      .value="${header.name}"
                      @input="${(e) =>
                        this.handleHeaderChange(index, "name", e.target.value)}"
                    />
                    <input
                      class="form-input ${error ? "is-error" : ""}"
                      type="${this.showHeaderValues ? "text" : "password"}"
                      placeholder="Header value"
                      aria-label="Header value"
                      .value="${header.value}"
                      @input="${(e) =>
                        this.handleHeaderChange(
                          index,
                          "value",
                          e.target.value,
                        )}"
                    />
                    <button
                      type="button"
                      class="btn btn-link"
                      title="Remove header"
                      aria-label="Remove header"
                      @click="${() => this.handleRemoveHeader(index)}"
                    >
                      ✕
                    </button>
                  </div>
                  ${error
                    ? html`<div class="form-input-hint text-error">
                        ${error}
                      </div>`
                    : ""}
                </div>
              `;
            })}
          </div>
          <div class="custom-headers-actions">
            <button
              type="button"
              class="btn btn-sm"
              @click="${this.handleAddHeader}"
            >
              Add header
            </button>
            ${this.customHeaders.length
              ? html`
                  <label class="form-checkbox">
                    <input
                      type="checkbox"
                      .checked="${this.showHeaderValues}"
                      @change="${(e) =>
                        this.handleInputChange(e, "showHeaderValues")}"
                    />
                    <i class="form-icon"></i>
                    <span>Show values</span>
                  </label>
                `
              : ""}
          </div>
          <div class="form-input-hint">
            Additional HTTP headers to send with every request to your linkding
            server. Useful when linkding sits behind a reverse proxy or an
            identity-aware proxy that requires its own authentication, such as
            Cloudflare Access service tokens (<samp>CF-Access-Client-Id</samp>
            and <samp>CF-Access-Client-Secret</samp>). Leave empty if you
            connect to linkding directly.
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="input-default-tags"
            >Default Tags</label
          >
          <input
            class="form-input"
            type="text"
            id="input-default-tags"
            placeholder=""
            .value="${this.default_tags}"
            @input="${(e) => this.handleInputChange(e, "default_tags")}"
          />
          <div class="form-input-hint">
            Set of tags that should be added to new bookmarks by default.
          </div>
        </div>

        <div class="form-group">
          <label class="form-checkbox">
            <input
              type="checkbox"
              .checked="${this.unreadSelected}"
              @change="${(e) => this.handleInputChange(e, "unreadSelected")}"
            />
            <i class="form-icon"></i>
            <span>Pre-select unread when adding bookmark</span>
          </label>
          <div class="form-input-hint">
            Marks new bookmarks as unread by default.
          </div>
        </div>

        <div class="form-group">
          <label class="form-checkbox">
            <input
              type="checkbox"
              .checked="${this.shareSelected}"
              @change="${(e) => this.handleInputChange(e, "shareSelected")}"
            />
            <i class="form-icon"></i>
            <span>Pre-select share when saving bookmark</span>
          </label>
          <div class="form-input-hint">
            Marks new bookmarks as shared by default. Only useful if you have
            enabled bookmark sharing in linkding.
          </div>
        </div>

        <div class="form-group">
          <label class="form-checkbox">
            <input
              type="checkbox"
              .checked="${this.useBrowserMetadata}"
              @change="${(e) =>
                this.handleInputChange(e, "useBrowserMetadata")}"
            />
            <i class="form-icon"></i>
            <span>Use browser metadata</span>
          </label>
          <div class="form-input-hint">
            By default, the extension will fetch the page title and description
            from the linkding server when adding a new bookmark. Enabling this
            will use the metadata from the current browser tab instead. This
            gives better results for websites that use bot detection or require
            login, but can give worse results for websites that don't properly
            update the page title or description while browsing.
          </div>
        </div>

        <div class="form-group">
          <label class="form-checkbox">
            <input
              type="checkbox"
              .checked="${this.runSinglefile}"
              @change="${(e) => this.handleInputChange(e, "runSinglefile")}"
            />
            <i class="form-icon"></i>
            <span>Run Singlefile after adding new bookmark</span>
          </label>
          <div class="form-input-hint">
            Run the Singlefile extension on the current tab after adding a new
            bookmark. This will save the current page as a single HTML file and
            attach it as snapshot to the bookmark.
            <br />
            <br />
            <strong>Note:</strong> This requires having the Singlefile extension
            installed in your browser, and the extension must be configured to
            upload HTML files to the respective linkding REST API endpoint. You
            also need at least version 1.39.0 of the linkding server. See the
            <a href="https://linkding.link/archiving/" target="_blank"
              >documentation</a
            >
            for more information.
          </div>
        </div>

        <div class="form-group">
          <label class="form-checkbox">
            <input
              type="checkbox"
              .checked="${this.precacheEnabled}"
              @change="${(e) => this.handleInputChange(e, "precacheEnabled")}"
            />
            <i class="form-icon"></i>
            <span>Pre-load page information while browsing</span>
          </label>
          <div class="form-input-hint">
            Pre-loads the page title and description while browsing, so that
            these are already available when opening the add bookmark popup.
            Otherwise the page title and description will be fetched after
            opening popup, which can take a moment for them to show up.
            <br />
            <br />
            Enabling this will also enable the extension to show a starred
            linkding logo if the website in question is already bookmarked.
            <br />
            <br />
            <strong>Note:</strong> This will send the URL of all websites that
            you visit to your Linkding server, which will also be stored in the
            server logs.
          </div>
        </div>

        <div class="form-group">
          <label class="form-checkbox">
            <input
              type="checkbox"
              .checked="${this.closeAddBookmarkWindowOnSave}"
              @change="${(e) =>
                this.handleInputChange(e, "closeAddBookmarkWindowOnSave")}"
            />
            <i class="form-icon"></i>
            <span
              >Automatically close the popup window after saving a
              bookmark</span
            >
          </label>
          <div class="form-input-hint">
            The popup window will automatically close once you've saved a
            bookmark, otherwise by default it will remain open until you close
            it.
          </div>
        </div>

        ${this.closeAddBookmarkWindowOnSave
          ? html`
              <div class="form-group">
                <label class="form-label" for="input-close-window-on-save-time"
                  >Popup window close time delay after saving a bookmark<span
                    class="text-error"
                    >*</span
                  ></label
                >
                <input
                  class="form-input"
                  type="number"
                  id="input-close-window-on-save-time"
                  .value="${this.closeAddBookmarkWindowOnSaveMs}"
                  @input="${(e) =>
                    this.handleInputChange(
                      e,
                      "closeAddBookmarkWindowOnSaveMs",
                    )}"
                />
                <div class="form-input-hint">
                  The time in milliseconds to wait before closing the bookmark
                  popup window after saving a bookmark.
                </div>
              </div>
            `
          : ""}

        <div class="button-row">
          ${this.isSuccess
            ? html`
                <div class="status text-success mr-2">
                  ${icons.success()}
                  <span>Connection successful</span>
                </div>
              `
            : ""}
          ${this.isError
            ? html`
                <div class="status text-error mr-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                    <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                    <path d="M12 9v4" />
                    <path d="M12 16v.01" />
                  </svg>
                  <span>Connection failed</span>
                </div>
              `
            : ""}
          <button
            type="submit"
            class="btn btn-primary btn-wide ml-2"
            ?disabled="${!(this.baseUrl && this.token) ||
            this.hasHeaderErrors()}"
          >
            Save
          </button>
        </div>
      </form>
    `;
  }
}

customElements.define("ld-options", Options);
