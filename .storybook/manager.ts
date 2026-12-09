import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

// Storybook chrome is separate from the preview iframe and has its own theme API.
addons.setConfig({
  theme: create({
    base: 'dark',
    brandTitle: 'Nota',
    appBg: '#1a242d',
    appContentBg: '#152631',
    appPreviewBg: '#1a242d',
    appBorderColor: '#43535d',
    barBg: '#26333e',
    barTextColor: '#a9bac5',
    barSelectedColor: '#efbe73',
    barHoverColor: '#efbe73',
    textColor: '#f0e6d4',
    textMutedColor: '#a9bac5',
    colorPrimary: '#e5ad55',
    colorSecondary: '#efbe73',
  }),
});
