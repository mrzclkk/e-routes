// react-native-maps yerel modüllere dayanıyor; Jest'in JS-only ortamında
// çalışmıyor. Jest, node_modules paketleri için <rootDir>/__mocks__/<paket>.js
// dosyasını otomatik kullanır — bu, react-native-maps'in kendi
// dokümantasyonunun da önerdiği standart test mock'u.
const React = require('react');
const { View } = require('react-native');

const MockMapView = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref }, props.children),
);
const MockMarker = (props) => React.createElement(View, props);

module.exports = {
  __esModule: true,
  default: MockMapView,
  Marker: MockMarker,
  PROVIDER_GOOGLE: 'google',
  PROVIDER_DEFAULT: 'default',
};
