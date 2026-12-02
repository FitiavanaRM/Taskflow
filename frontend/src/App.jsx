import { useEffect, useState } from 'react';
import axios from 'axios';

export default function App() {
  const [status, setStatus] = useState('Vérification...');

  useEffect(() => {
    axios
      .get('/api/health')
      .then(({ data }) => setStatus(`API : ${data.api} | Base de données : ${data.database}`))
      .catch(() => setStatus("Impossible de joindre l'API"));
  }, []);

  return (
    <main style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>TaskFlow</h1>
      <p>{status}</p>
    </main>
  );
}