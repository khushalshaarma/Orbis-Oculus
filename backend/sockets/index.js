const { Server } = require('socket.io');

module.exports = function mountSockets(httpServer, aggregator) {
  const origin = process.env.CORS_ORIGIN || '*';
  const io = new Server(httpServer, {
    cors: { origin }
  });

  io.on('connection', (socket) => {
    console.log('socket connected', socket.id);

    // send latest on connect
    try {
      socket.emit('entities:init', aggregator.getLatest());
    } catch (e) {
      socket.emit('entities:init', []);
    }

    // viewport request -> return filtered data
    socket.on('viewport:update', (data, cb) => {
      try {
        const bbox = data && data.bbox;
        const zoom = data && data.zoom;
        const results = aggregator.queryViewport(bbox, zoom);
        if (typeof cb === 'function') cb(results);
        else socket.emit('viewport:response', results);
      } catch (err) {
        if (typeof cb === 'function') cb([]);
      }
    });

    socket.on('disconnect', () => {
      // gracefully
    });
  });

  // broadcast updates every time aggregator emits 'updated'
  if (aggregator && typeof aggregator.on === 'function') {
    aggregator.on('updated', () => {
      try {
        io.emit('entities:update', aggregator.getLatest());
      } catch (e) {
        // noop
      }
    });
  }
};
