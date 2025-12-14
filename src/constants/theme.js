const theme = {
  colors: {
    background: '#DEDFF7',      // основний фон
    primary: '#91BAA4',         // основні кнопки
    primaryDark: '#68A082',     // темніший акцент (для hover, другої кнопки)
    text: '#333333',            // текст
    textLight: '#666666',       // другорядний текст
    surface: '#FFFFFF',         // картки, інпути
    error: '#B00020',
  },
  spacing: (multiplier = 1) => 8 * multiplier, // s: 8, m: 16, l: 24
  borderRadius: 12,
};

export default theme;