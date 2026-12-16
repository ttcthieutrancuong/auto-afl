const lintStagedConfig = {
  '*.{ts,tsx,js,mjs}': ['eslint --fix'],
  '*.{ts,tsx,js,mjs,json,md,css}': ['prettier --write'],
};

export default lintStagedConfig;
