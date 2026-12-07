import * as net from 'net';

export class PLCNotifier {
    private static pending = Promise.resolve();
    private static readonly timeoutMs = 5000;

    static readonly config = { host: '192.168.0.201', port: 3031 };

    public static notify(id: number): Promise<void> {
        const { host, port } = this.config;
        const context = `PLC ${host}:${port} action_queue.ID=${id}`;
        this.pending = this.pending.then(() => this.send(id, host, port, context)).catch((error: Error) => {
            console.error(`${context} ${error.message}`);
        });
        return this.pending;
    }

    private static send(id: number, host: string, port: number, context: string): Promise<void> {
        const packet = Uint8Array.of(2, 1, Math.floor((id % 65535) / 256), id % 256);
        return new Promise<void>(resolve => {
            const socket = net.createConnection({ host, port });
            let phase = 'connecting';
            const deadline = setTimeout(() => {
                socket.destroy(new Error(`ETIMEDOUT after ${this.timeoutMs} ms`));
            }, this.timeoutMs);
            socket.once('connect', () => {
                phase = 'writing packet';
                socket.end(packet);
            });
            socket.once('finish', () => {
                phase = 'waiting for TCP close';
                console.log(`${context} packet written to TCP socket`);
            });
            socket.once('error', error => console.error(`${context} ${phase}: ${error.message}`));
            socket.once('close', () => {
                clearTimeout(deadline);
                resolve();
            });
            socket.resume();
        });
    }
}
