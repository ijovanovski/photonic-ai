import express from 'express';

const app = express();
app.use(express.static('public'));

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 Photonic AI Live: http://localhost:${PORT}`);
    console.log(`Using: Firefox/Chrome/Edge`);
});