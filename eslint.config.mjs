import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'

const eslintConfig = [
  ...nextVitals,
  ...nextTypeScript,
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'],
  },
  {
    // Mock data is an implementation detail of the service layer.
    files: ['**/*.{ts,tsx}'],
    ignores: ['services/**', 'mocks/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/mocks', '@/mocks/*', '**/mocks/*'],
              message: 'Only the service layer (services/) may import mock data.',
            },
          ],
        },
      ],
    },
  },
]

export default eslintConfig
