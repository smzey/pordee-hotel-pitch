import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import ProtoApp from './ProtoApp';
import './styles.css';
import './proto.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProtoApp />
  </StrictMode>
);
