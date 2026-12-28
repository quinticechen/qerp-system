import 'i18next';
import type zhTW from './resources/zh-TW';

// Keys are checked against the source language
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: typeof zhTW;
  }
}
