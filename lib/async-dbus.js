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
