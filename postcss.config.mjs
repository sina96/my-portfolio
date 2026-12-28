/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    "postcss-prefix-selector": {
      prefix: "html:has(.anita-page)",
      includeFiles: ["/anita/anita.css"],
      transform(prefix, selector) {
        // Tailwind preflight must cover html/body, but only on the Anita route.
        if (selector === "html" || selector === ":root") return prefix;
        if (selector === "body") return "body:has(.anita-page)";
        if (selector.startsWith("[data-theme=")) return prefix + selector;
        return `${prefix} ${selector}`;
      },
    },
    autoprefixer: {},
  },
};

export default config;
