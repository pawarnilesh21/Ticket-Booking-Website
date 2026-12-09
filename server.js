const http = require('http');
const fs = require('fs');

// Only these website files can be opened.
const files = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/admin.html': 'admin.html',
  '/concert.html': 'concert.html',
  '/style.css': 'style.css',
  '/app.js': 'app.js'
};

http.createServer(function (request, response) {
  // Ignore the concert ID when choosing which file to open.
  const address = request.url.split('?')[0];
  const file = files[address];

  if (!file) {
    response.statusCode = 404;
    response.end('Page not found');
    return;
  }

  // Tell the browser what kind of file it is receiving.
  let type = 'text/html';
  if (file === 'style.css') type = 'text/css';
  if (file === 'app.js') type = 'text/javascript';
  response.setHeader('Content-Type', type);

  fs.readFile(__dirname + '/' + file, function (error, data) {
    if (error) {
      response.statusCode = 500;
      response.end('Could not open file');
      return;
    }
    response.end(data);
  });
}).listen(3000, '127.0.0.1', function () {
  console.log('Open http://localhost:3000');
});


// A different origin have different databased 
// if we change listen port number then  the new datbase is created with different origin 