// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PgpTool } from "@/app/(site)/pgp/PgpTool";
import { checkSignature, encryptText } from "@/app/(site)/pgp/pgp";
import type { SignatureCheck } from "@/app/(site)/pgp/pgp";

vi.mock("openpgp", () => ({}));
vi.mock("@/app/(site)/pgp/pgp", () => ({ PGP_LIMIT: 100_000, encryptText: vi.fn(), checkSignature: vi.fn() }));

let root: Root;
let finishEncrypt: (value: string) => void;
let finishCheck: (value: SignatureCheck) => void;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.mocked(encryptText).mockReset().mockImplementation(() => new Promise((resolve) => { finishEncrypt = resolve; }));
  vi.mocked(checkSignature).mockReset().mockImplementation(() => new Promise((resolve) => { finishCheck = resolve; }));
  document.body.innerHTML = "<div></div>";
  root = createRoot(document.body.firstElementChild!);
  await act(async () => root.render(createElement(PgpTool, { armoredKey: "key", revoked: false, emailUrl: "mailto:x" })));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

const field = (id: string) => document.querySelector<HTMLTextAreaElement>(`textarea[id$="-${id}"]`);
const button = (label: string) => [...document.querySelectorAll("button")].find((item) => item.textContent === label)!;
const press = (label: string) => act(async () => button(label).click());
const type = (id: string, value: string) => act(async () => {
  const element = field(id)!;
  // React ignores a value set directly on the element.
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
});

async function startEncrypting(): Promise<void> {
  await type("message", "secret");
  await press("Encrypt");
  await vi.waitFor(() => expect(encryptText).toHaveBeenCalled());
  expect(button("Encrypt").disabled).toBe(true);
}

async function startChecking(): Promise<void> {
  await type("signed", "signed text");
  await press("Check");
  await vi.waitFor(() => expect(checkSignature).toHaveBeenCalled());
}

test("encrypting finishes while a signature is typed and checked", async () => {
  await startEncrypting();
  await startChecking();
  await act(async () => finishEncrypt("ENCRYPTED"));
  expect(field("result")?.value).toBe("ENCRYPTED");
  expect(button("Encrypt").disabled).toBe(false);
});

test("a signature check finishes while a message is typed and encrypted", async () => {
  await startChecking();
  await startEncrypting();
  await act(async () => finishCheck({ status: "invalid" }));
  expect(document.querySelector(".site-pgp-answer")?.textContent).toMatch(/^No\./);
});

test("an answer for text that changed in the meantime is dropped", async () => {
  await startEncrypting();
  await type("message", "something else");
  expect(button("Encrypt").disabled).toBe(false);
  await act(async () => finishEncrypt("ENCRYPTED"));
  expect(field("result")).toBeNull();

  await startChecking();
  await type("signed", "other text");
  await act(async () => finishCheck({ status: "invalid" }));
  expect(document.querySelector(".site-pgp-answer")?.textContent).toBe("");
});
