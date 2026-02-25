const express = require('express');
const mustacheExpress = require('mustache-express');
const bodyParser = require('body-parser');
const fs = require('fs');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const dbFile = './data/db.json';

app.engine('mustache', mustacheExpress());
app.set('view engine', 'mustache');
app.set('views', __dirname + '/views');
app.use(express.static('public'));
app.use(bodyParser.urlencoded({ extended: true }));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage: storage });

const getPhotos = () => {
    if (!fs.existsSync(dbFile)) return [];
    return JSON.parse(fs.readFileSync(dbFile));
};

app.get('/', (req, res) => {
    const photos = getPhotos();
    res.render('index', { photos, hasPhotos: photos.length > 0 });
});

app.get('/add', (req, res) => res.render('upload'));
app.post('/add', upload.single('image'), (req, res) => {
    const photos = getPhotos();
    photos.push({
        id: uuidv4(),
        title: req.body.title,
        image: req.file ? '/uploads/' + req.file.filename : '',
        date: new Date().toLocaleDateString()
    });
    fs.writeFileSync(dbFile, JSON.stringify(photos, null, 2));
    res.redirect('/');
});

app.get('/delete/:id', (req, res) => {
    const photos = getPhotos().filter(p => p.id !== req.params.id);
    fs.writeFileSync(dbFile, JSON.stringify(photos, null, 2));
    res.redirect('/');
});

app.listen(3000, () => console.log('Server Lab 2 running on port 3000'));