import { useEffect, useState } from 'react';
import api from './services/api';

function App() {
    const [message, setMessage] = useState('');

    useEffect(() => {
        api.get('/api/test')
            .then(response => {
                setMessage(response.data);
            })
            .catch(error => {
                console.error(error);
                setMessage('Erreur de connexion au backend');
            });
    }, []);

    return (
        <div className="container mt-5">
            <h1>NewsAggregator</h1>
            <p>{message}</p>
        </div>
    );
}

export default App;