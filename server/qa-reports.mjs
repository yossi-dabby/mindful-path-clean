// Internal review documents belong outside public/, including in native bundles.
export function isQaReport(path) {
  return /(?:^|\/)qa[-_](?:findings|report)(?:[-_.][^/]*)?\/?$/i.test(path);
}
