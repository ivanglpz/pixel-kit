import { describe, expect, it } from "vitest";
import { isPublicAddress, parseRemoteImageUrl } from "./image-url";

describe("parseRemoteImageUrl", () => {
  it("accepts a public https URL", () => {
    expect(
      parseRemoteImageUrl("https://res.cloudinary.com/demo/image/upload/a.png")
        ?.href,
    ).toBe("https://res.cloudinary.com/demo/image/upload/a.png");
  });

  it("rejects schemes other than https", () => {
    expect(parseRemoteImageUrl("http://example.com/a.png")).toBeNull();
    expect(parseRemoteImageUrl("file:///etc/passwd")).toBeNull();
    expect(parseRemoteImageUrl("ftp://example.com/a.png")).toBeNull();
    expect(parseRemoteImageUrl("not a url")).toBeNull();
  });

  it("rejects credentials and explicit ports", () => {
    expect(
      parseRemoteImageUrl("https://user:pass@example.com/a.png"),
    ).toBeNull();
    expect(parseRemoteImageUrl("https://example.com:8443/a.png")).toBeNull();
  });
});

describe("parseRemoteImageUrl hosts", () => {
  it("rejects local host names", () => {
    expect(parseRemoteImageUrl("https://localhost/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://api.localhost/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://printer.local/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://metadata.internal/a.png")).toBeNull();
  });

  it("rejects private and loopback IP literals, also in encoded forms", () => {
    expect(parseRemoteImageUrl("https://127.0.0.1/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://0x7f.1/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://2130706433/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://169.254.169.254/latest")).toBeNull();
    expect(parseRemoteImageUrl("https://10.0.0.5/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://[::1]/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://[::ffff:127.0.0.1]/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://[fd00::1]/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://[2001::1]/a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://[fec0::1]/a.png")).toBeNull();
  });

  it("rejects blocked hosts written with a trailing dot", () => {
    expect(parseRemoteImageUrl("https://localhost./a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://localhost.../a.png")).toBeNull();
    expect(parseRemoteImageUrl("https://127.0.0.1./a.png")).toBeNull();
    expect(
      parseRemoteImageUrl("https://metadata.google.internal./a.png"),
    ).toBeNull();
  });

  it("accepts a public IP literal", () => {
    expect(parseRemoteImageUrl("https://93.184.216.34/a.png")).not.toBeNull();
  });
});

describe("isPublicAddress IPv4", () => {
  it("blocks the private, loopback, link-local and reserved IPv4 ranges", () => {
    const blocked = [
      "0.0.0.0",
      "10.1.2.3",
      "100.64.0.1",
      "127.0.0.1",
      "169.254.169.254",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "198.18.0.1",
      "224.0.0.1",
      "255.255.255.255",
    ];

    expect(blocked.filter(isPublicAddress)).toEqual([]);
  });

  it("allows public IPv4 addresses next to the blocked ranges", () => {
    const allowed = ["8.8.8.8", "172.15.255.255", "172.32.0.1", "100.128.0.1"];

    expect(allowed.filter(isPublicAddress)).toEqual(allowed);
  });
});

describe("isPublicAddress IPv6", () => {
  it("blocks loopback, unique local, link-local and mapped private IPv6", () => {
    const blocked = [
      "::",
      "::1",
      "fc00::1",
      "fd12:3456::1",
      "fe80::1",
      "ff02::1",
      "::ffff:7f00:1",
      "::ffff:10.0.0.1",
      "64:ff9b::a9fe:a9fe",
      "2002:c0a8:101::1",
      "2001::1",
      "2001:0:4136:e378:8000:63bf:3fff:fdd2",
      "fec0::1",
      "feff::1",
      "::ffff:0:7f00:1",
      "::ffff:0:808:808",
    ];

    expect(blocked.filter(isPublicAddress)).toEqual([]);
  });

  it("allows public IPv6 addresses", () => {
    const allowed = [
      "2606:4700:4700::1111",
      "2a00:1450:4001:80b::200e",
      "2001:4860:4860::8888",
    ];

    expect(allowed.filter(isPublicAddress)).toEqual(allowed);
  });

  it("treats text that is not an IP address as not public", () => {
    expect(isPublicAddress("example.com")).toBe(false);
    expect(isPublicAddress("999.1.1.1")).toBe(false);
    expect(isPublicAddress("fe80::1%eth0")).toBe(false);
  });
});
