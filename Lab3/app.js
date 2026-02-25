const express = require('express');
const mustacheExpress = require('mustache-express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');

const app = express();

mongoose.connect('mongodb://127.0.0.1:27017/photolab')
    .then(() => console.log('MongoDB Connected'));

const User = mongoose.model('User', new mongoose.Schema({
    username: String,
    password: String
}));

const Photo = mongoose.model('Photo', new mongoose.Schema({
    title: String,
    image: String,
    owner: String
}));

app.engine('mustache', mustacheExpress());
app.set('view engine', 'mustache');
app.set('views', __dirname + '/views');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: 'secret',
    resave: false,
    saveUninitialized: false
}));

const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, 'public/uploads/'),
        filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
    })
});

const checkAuth = (req, res, next) => {
    if (req.session.userId) next();
    else res.redirect('/login');
};

app.get('/', checkAuth, async (req, res) => {
    const photos = await Photo.find({ owner: req.session.userId });
    res.render('index', { photos, hasPhotos: photos.length > 0, user: req.session.username });
});

app.get('/login', (req, res) => res.render('login'));
app.post('/login', async (req, res) => {
    const user = await User.findOne({ username: req.body.username });
    if (user && await bcrypt.compare(req.body.password, user.password)) {
        req.session.userId = user._id;
        req.session.username = user.username;
        res.redirect('/');
    } else {
        res.redirect('/login');
    }
});
app.get('/register', (req, res) => res.render('register'));
app.post('/register', async (req, res) => {
    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    await User.create({ username: req.body.username, password: hashedPassword });
    res.redirect('/login');
});

app.get('/add', checkAuth, (req, res) => res.render('upload'));
app.post('/add', checkAuth, upload.single('image'), async (req, res) => {
    await Photo.create({
        title: req.body.title,
        image: '/uploads/' + req.file.filename,
        owner: req.session.userId
    });
    res.redirect('/');
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

app.listen(3000, () => console.log('Server Lab 3 running'));