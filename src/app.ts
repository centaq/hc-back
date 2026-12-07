import express, { RequestHandler } from "express";
import compression from "compression";
var path = require('path');
import * as bodyParser from "body-parser";
import { GlobalRoutes } from "./routes/global";
import { FileStorage } from './controllers/FileStorage';

var storage = require('node-persist');

class App {
    public app: express.Application = express();

    constructor() {
        storage.init();
        this.config();
        this.dirSetup();
        GlobalRoutes.configure(this.app);
    }

    private config(): void{
        this.app.use(compression());
        this.app.use(bodyParser.json());
        this.app.use(bodyParser.urlencoded({ extended: false }));
        
        this.app.get('/', (req, res) => {
            res.sendFile(path.join(__dirname, 'public', 'index.html'));
        });
        this.app.use('/', <RequestHandler>express.static(__dirname + '/public', {
            maxAge: '1m',
            immutable: true
        }));
    }

    private dirSetup(): void{
        FileStorage.createDir('sessions');
        FileStorage.createDir('tokens');
    }
}
export default new App().app;
