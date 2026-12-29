import { IRequestSchema } from '../interfaces/IGlobal';
import { PLCNotifier } from './PLCNotifier';
import { QueryHelper } from '../helpers/QueryHelper';
import { SQLHelper } from '../helpers/SQLHelper';

export class DataHandler {

    public static async retrieve(req: any, includeAverages = true) {
        const schema = this.parseRequest(req);
        const averagesPending = !includeAverages && Object.keys(schema.aggr).length > 0;
        if (averagesPending) {
            schema.aggr = {};
        }
        const data = await this.retrieveData(schema);
        return { value: this.prepareResult(req, data, averagesPending), averagesPending };
    }

    public static async insertAction(user: string, req: IStateChange) {
        console.log("insertAction");
        var param: any[] = [];
        console.log(req);
        param.push(user);
        if (req.type !== undefined) {
            if (req.type == "light")
                param.push(1);
            else if (req.type == "led") 
                param.push(2);
            else if (req.type == "blind_up") 
                param.push(3);
            else if (req.type == "blind_down") 
                param.push(4);
            param.push(0);
            param.push(req.sensor);
        } else {
            var data = req.sensor.split(".");
            data.forEach(el => {
                param.push(parseInt(el));
            });
        }
        param.push(req.cmd);
        param.push(req.value);
        
        let tmp : any = await SQLHelper.executeQuery('INSERT INTO action_queue (user, timestamp, floor, room, sensor, cmd, value) VALUES (?,NOW(),?,?,?,?,?)', param);
        void PLCNotifier.notify(tmp.insertId);
    }

    public static parseRequest(request: any): IRequestSchema {
        let schema : IRequestSchema = {
            conf: [],
            aggr: {},
            state: {}
        }

        for(let ctrlUid in request) {
            const ctrl = request[ctrlUid];
            for(let sensorId in ctrl.sensors) {
                const sensor = ctrl.sensors[sensorId];
                if (sensorId.startsWith("c.")) {
                    schema.conf.push(sensorId.substring("c.".length));
                } else if (sensorId.startsWith("avg.cd.")) {
                    schema.aggr[sensorId.substring("avg.cd.".length)] = {
                        type: "avg",
                        selector: "cd"
                    };
                } else {
                    if (!(sensorId in schema.state)) {
                        schema.state[sensorId] = {};
                    }
                    if (sensor.stats) {
                        schema.state[sensorId][ctrlUid] = sensor.statsConfig;
                    }
                }
            }
        }
        return schema;
    }

    private static prepareResult(request: any, data: Record<string, unknown>, averagesPending: boolean) {
        const result: Record<string, unknown> = { date: data.date ?? null };
        for (const ctrlUid of Object.keys(request)) {
            const sensors: Record<string, { data: unknown }> = {};
            for (const sensor of Object.keys(request[ctrlUid].sensors)) {
                if (!averagesPending || !sensor.startsWith('avg.cd.')) {
                    sensors[sensor] = { data: data[sensor] };
                }
            }
            result[ctrlUid] = { sensors };
        }
        return result;
    }

    public static async getStats(param: any) {
        let data: any = [];
        const stat = {period: param.period, points: 60};
        let count: any = await SQLHelper.executeQuery(QueryHelper.buildStatsCountSql(stat));
        let tmp = await SQLHelper.executeQuery(QueryHelper.buildStatsSql(param.stats, stat, count[0]["c"]));
        return {data: tmp, guid: param.guid};
    }

    private static async retrieveData(schema: IRequestSchema) {
        const queries: string[] = [];
        if (Object.keys(schema.state).length > 0) {
            queries.push(QueryHelper.buildSensorStateSql(schema.state));
        }
        if (schema.conf.length > 0) {
            queries.push(QueryHelper.buildSensorConfSql(schema.conf));
        }
        queries.push(...Object.values(QueryHelper.buildSensorAggrSql(schema.aggr)));

        const data: Record<string, unknown> = {};
        for (const query of queries) {
            const [row] = await SQLHelper.executeQuery<Record<string, unknown>[]>(query, undefined, 30000);
            if (!row) {
                throw new Error('Dashboard query returned no rows');
            }
            Object.assign(data, row);
        }
        return data;
    }
}

export interface IStateChange {
    type?: string;
    sensor: string;
    cmd: number;
    value?: number;
}
