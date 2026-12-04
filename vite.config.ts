import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/ks-schema/', // <-- ВОТ ЭТА СТРОЧКА ОЧЕНЬ ВАЖНА!
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Схема КС Волгограда',
        short_name: 'Схема КС',
        description: 'Интерактивная схема контактной сети',
        theme_color: '#2c3e50',
        background_color: '#ffffff',
        display: 'standalone', // Скрывает адресную строку браузера
        icons: [
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ]
});