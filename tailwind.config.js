var config = {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            colors: {
                forest: {
                    DEFAULT: '#14532D',
                    50: '#F0F7F2',
                    100: '#DCE8D8',
                    200: '#B8D2B1',
                    300: '#8AB682',
                    400: '#5C9655',
                    500: '#357834',
                    600: '#1F632E',
                    700: '#14532D',
                    800: '#104224',
                    900: '#0B2F1A',
                },
                emeraldBrand: {
                    DEFAULT: '#10B981',
                    50: '#ECFDF5',
                    100: '#D1FAE5',
                    500: '#10B981',
                    600: '#059669',
                    700: '#047857',
                },
                sage: {
                    DEFAULT: '#DCE8D8',
                    50: '#F4F8F2',
                    100: '#DCE8D8',
                    200: '#C5DAC0',
                },
                cream: {
                    DEFAULT: '#FAF9F4',
                    50: '#FDFCF9',
                    100: '#FAF9F4',
                    200: '#F3F0E6',
                    300: '#E7E2D2',
                },
                charcoal: {
                    DEFAULT: '#18181B',
                    muted: '#52525B',
                    subtle: '#71717A',
                },
            },
            fontFamily: {
                sans: [
                    'Inter',
                    'ui-sans-serif',
                    'system-ui',
                    '-apple-system',
                    'BlinkMacSystemFont',
                    'Segoe UI',
                    'Roboto',
                    'sans-serif',
                ],
            },
            boxShadow: {
                card: '0 1px 2px 0 rgba(20, 83, 45, 0.04), 0 1px 3px 0 rgba(17, 24, 39, 0.05)',
                'card-hover': '0 4px 12px -2px rgba(20, 83, 45, 0.08), 0 2px 6px -1px rgba(17, 24, 39, 0.04)',
                popover: '0 10px 28px -4px rgba(17, 24, 39, 0.12)',
            },
            borderRadius: {
                xl: '0.875rem',
                '2xl': '1rem',
            },
        },
    },
    plugins: [],
};
export default config;
