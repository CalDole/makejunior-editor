export default {
  // Relative paths, so that the built pages also work in a subfolder of a website.
  base: "./",
  build: {
    // The licenses of all packages that end up in the built pages.
    license: { fileName: "licenses.md" },
    rollupOptions: { input: ["index.html", "click.html"] },
  },
};
