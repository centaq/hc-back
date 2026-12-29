import * as mysql from 'mysql';
require('dotenv').config();

export class SQLHelper {
    static readonly connString : mysql.ConnectionConfig = {
        host: process.env.CONF_DB_HOST,
        user: process.env.CONF_DB_USER,
        password: process.env.CONF_DB_PASS,
        database: process.env.CONF_DB_NAME
    }

    private static readonly pool = mysql.createPool(this.connString);

    public static executeQuery<T = any>(sql: string, values?: unknown[], timeout?: number): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            this.pool.query({ sql, timeout }, values, (error, result) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            });
        });
    }
}
