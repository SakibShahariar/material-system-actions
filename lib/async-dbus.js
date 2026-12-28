// SPDX-License-Identifier: GPL-2.0-or-later

/** Convert a Gio.DBusConnection.call callback into a Promise. */
export function callDBusAsync(connection, busName, objectPath, interfaceName, methodName, parameters, replyType, flags, timeoutMs, cancellable = null) {
    return new Promise((resolve, reject) => {
        connection.call(
            busName,
            objectPath,
            interfaceName,
            methodName,
            parameters,
            replyType,
            flags,
            timeoutMs,
            cancellable,
            (source, result) => {
                try {
                    resolve(source.call_finish(result));
                } catch (error) {
                    reject(error);
                }
            }
        );
    });
}

/** Map items with a fixed upper bound on concurrent asynchronous work. */
export async function mapWithConcurrency(items, limit, mapper) {
    if (!Number.isInteger(limit) || limit < 1) throw new RangeError('Concurrency limit must be a positive integer.');
    const results = new Array(items.length);
    let cursor = 0;
    const worker = async () => {
        while (cursor < items.length) {
            const index = cursor++;
            results[index] = await mapper(items[index], index);
        }
    };
    await Promise.all(Array.from({length: Math.min(limit, items.length)}, () => worker()));
    return results;
}
