import { ChakraProvider } from '@chakra-ui/react';
import AppRouteProvider from './routes/AppRouteProvider';
import React from 'react';
import './App.css';
import { theme } from './ui/theme/theme';

function App() {
  return (
    <ChakraProvider
      theme={theme}
      toastOptions={{ defaultOptions: { position: 'top' } }}
    >
      <AppRouteProvider />
    </ChakraProvider>
  );
}

export default App;
