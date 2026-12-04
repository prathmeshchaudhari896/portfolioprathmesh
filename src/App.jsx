import { useEffect } from 'react';
import parse from 'html-react-parser';
import sourceDocument from '../Prathmesh Chaudhari final.html?raw';
import '../styles.css';

const bodyMarkup = sourceDocument.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? '';
const pageMarkup = bodyMarkup.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');

function loadThree() {
  if (window.THREE) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Unable to load the 3D library.'));
    document.head.appendChild(script);
  });
}

export default function App() {
  useEffect(() => {
    let disposed = false;

    async function initializePageBehaviors() {
      try {
        await loadThree();
        if (disposed) return;
        await import('../app.js');
        if (!disposed) await import('../script.js');
      } catch (error) {
        console.error('Unable to initialize portfolio behaviors:', error);
      }
    }

    initializePageBehaviors();
    return () => { disposed = true; };
  }, []);

  return parse(pageMarkup);
}