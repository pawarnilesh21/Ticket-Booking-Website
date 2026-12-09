// Shared browser storage. Data is saved as JSON text.
const DATA_KEY = 'livestage-data';
const SESSION_KEY = 'livestage-user';

function readData() {
  return JSON.parse(localStorage.getItem(DATA_KEY));
}

function saveData(data) {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

function futureDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(19, 0, 0, 0);
  return date.toISOString();
}

// Create sample records only on the first visit.
if (!localStorage.getItem(DATA_KEY)) {
  const data = {
    users: [
      { username: 'admin1', password: 'admin123', role: 'admin' }
    ],
    concerts: [
      {
        id: '1',
        artist: 'The Midnight Echo',
        date: futureDate(14),
        location: 'Bengaluru - City Arena',
        price: 799,
        tickets: 80,
        end: futureDate(13)
      },
      {
        id: '2',
        artist: 'Acoustic Evenings',
        date: futureDate(21),
        location: 'Mumbai - Open Air Theatre',
        price: 499,
        tickets: 45,
        end: futureDate(20)
      },
      {
        id: '3',
        artist: 'Neon Nights',
        date: futureDate(28),
        location: 'Delhi - Music Hall',
        price: 999,
        tickets: 0,
        end: futureDate(27)
      }
    ],
    bookings: []
  };

  saveData(data);
}

function currentUser() {
  const username = sessionStorage.getItem(SESSION_KEY);
  const data = readData();

  for (const user of data.users) {
    if (user.username === username) {
      return user;
    }
  }

  return null;
}

function findConcert(id) {
  const data = readData();

  for (const concert of data.concerts) {
    if (concert.id === id) {
      return concert;
    }
  }

  return null;
}

// Treat entered text as text, not HTML.
function escapeText(value) {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function formatPrice(price) {
  // Older saved concerts did not have a price field.
  if (price === undefined) {
    price = 0;
  }

  return 'INR ' + Number(price).toFixed(2);
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function closed(concert) {
  const now = new Date();
  return new Date(concert.end) <= now || new Date(concert.date) <= now;
}

function message(id, text, error) {
  const element = document.getElementById(id);
  element.textContent = text;

  if (error) {
    element.classList.add('error');
  } else {
    element.classList.remove('error');
  }
}

function details(concert) {
  let html = '<p class="tag">LIVE IN CONCERT</p>';
  html += '<h3>' + escapeText(concert.artist) + '</h3>';
  html += '<p>' + escapeText(formatDate(concert.date)) + '</p>';
  html += '<p>' + escapeText(concert.location) + '</p>';
  html += '<p>' + concert.tickets + ' tickets available</p>';
  html += '<p>Ticket price: ' + formatPrice(concert.price) + '</p>';
  html += '<p class="countdown" data-end="' + escapeText(concert.end) + '"></p>';
  return html;
}

function bookingAction(concert) {
  if (concert.tickets === 0) {
    return '<span class="sold">SOLD OUT</span>';
  }

  if (closed(concert)) {
    return '<span class="sold">Booking closed</span>';
  }

  return '<a class="button" href="concert.html?id=' + encodeURIComponent(concert.id) + '">Book Tickets</a>';
}

// Main page: show concerts and the current user's bookings.
function renderHome() {
  const data = readData();
  const user = currentUser();
  let concertHtml = '';
  let bookingHtml = '';

  for (const concert of data.concerts) {
    concertHtml += '<article class="card">';
    concertHtml += details(concert);
    concertHtml += bookingAction(concert);
    concertHtml += '</article>';
  }

  if (concertHtml === '') {
    concertHtml = '<p>No concerts yet. Check back soon.</p>';
  }

  document.getElementById('concert-list').innerHTML = concertHtml;
  document.getElementById('concert-count').textContent = data.concerts.length + ' shows';
  document.getElementById('auth-forms').hidden = user !== null;
  document.getElementById('logout').hidden = user === null;
  document.getElementById('my-bookings').hidden = user === null;

  if (user) {
    document.getElementById('account-link').textContent = 'My account';
    message('account-status', 'Logged in as ' + user.username);

    for (const booking of data.bookings) {
      if (booking.username === user.username) {
        bookingHtml += '<article class="panel">';
        bookingHtml += '<h3>' + escapeText(booking.artist) + '</h3>';
        bookingHtml += '<p>' + escapeText(formatDate(booking.date)) + '</p>';
        bookingHtml += '<p>' + escapeText(booking.location) + '</p>';
        bookingHtml += '<p>' + formatPrice(booking.price) + '</p>';
        bookingHtml += '<strong>1 ticket - Confirmed</strong></article>';
      }
    }
  } else {
    document.getElementById('account-link').textContent = 'Login / Register';
    message('account-status', 'Log in or register to confirm a booking.');
  }

  if (bookingHtml === '') {
    bookingHtml = '<p>You have no bookings yet.</p>';
  }

  document.getElementById('booking-list').innerHTML = bookingHtml;
  updateTimers();
}

// Show only the selected account form.
function showAccountForm(mode) {
  const loginSelected = mode === 'login';
  document.getElementById('login-form').hidden = !loginSelected;
  document.getElementById('register-form').hidden = loginSelected;
  document.getElementById('show-login').classList.toggle('secondary', !loginSelected);
  document.getElementById('show-register').classList.toggle('secondary', loginSelected);
  document.getElementById('show-login').setAttribute('aria-pressed', String(loginSelected));
  document.getElementById('show-register').setAttribute('aria-pressed', String(!loginSelected));
  message('login-message', '');
  message('register-message', '');
}

function registerUser(event) {
  event.preventDefault();
  const username = document.getElementById('register-name').value.trim();
  const password = document.getElementById('register-password').value;
  const data = readData();

  if (username.length < 6 || !/[0-9]/.test(username) || !password.trim()) {
    message('register-message', 'Enter a username with at least 6 characters and one number, and a password.', true);
    return;
  }

  for (const user of data.users) {
    if (user.username.toLowerCase() === username.toLowerCase()) {
      message('register-message', 'That username is already taken.', true);
      return;
    }
  }

  data.users.push({
    username: username,
    password: password,
    role: 'user'
  });

  saveData(data);
  document.getElementById('register-form').reset();
  showAccountForm('login');
  document.getElementById('login-name').value = username;
  message('login-message', 'Registration successful! You can now log in.');
  document.getElementById('login-password').focus();
}

function loginUser(event) {
  event.preventDefault();
  const username = document.getElementById('login-name').value.trim();
  const password = document.getElementById('login-password').value;
  const data = readData();

  for (const user of data.users) {
    if (user.username === username && user.password === password) {
      sessionStorage.setItem(SESSION_KEY, user.username);
      // Admin accounts manage concerts on their own page.
      if (user.role === 'admin') {
        window.location.href = 'admin.html';
        return;
      }

      document.getElementById('login-form').reset();
      message('login-message', '');
      renderHome();
      return;
    }
  }

  message('login-message', 'Incorrect username or password.', true);
}

// Countdown used on all three pages.
function updateTimers() {
  const timers = document.querySelectorAll('[data-end]');

  for (const timer of timers) {
    const remaining = new Date(timer.dataset.end).getTime() - Date.now();

    if (remaining <= 0) {
      timer.textContent = 'Booking closed';
    } else {
      const seconds = Math.floor(remaining / 1000);
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor(seconds % 86400 / 3600);
      const minutes = Math.floor(seconds % 3600 / 60);
      const lastSeconds = seconds % 60;
      timer.textContent = 'Closes in ' + days + 'd ' + hours + 'h ' + minutes + 'm ' + lastSeconds + 's';
    }
  }
}

setInterval(updateTimers, 1000);

// Run these events only on index.html.
if (document.getElementById('concert-list')) {
  document.getElementById('show-login').addEventListener('click', function () {
    showAccountForm('login');
  });
  document.getElementById('show-register').addEventListener('click', function () {
    showAccountForm('register');
  });
  document.getElementById('register-form').addEventListener('submit', registerUser);
  document.getElementById('login-form').addEventListener('submit', loginUser);
  document.getElementById('logout').addEventListener('click', function () {
    sessionStorage.removeItem(SESSION_KEY);
    showAccountForm('login');
    renderHome();
  });

  renderHome();

  // Refresh cards when their booking deadline passes.
  setInterval(function () {
    const buttons = document.querySelectorAll('#concert-list .button');

    for (const button of buttons) {
      const id = new URL(button.href).searchParams.get('id');
      const concert = findConcert(id);

      if (!concert || closed(concert)) {
        renderHome();
        return;
      }
    }
  }, 1000);

  window.addEventListener('storage', function (event) {
    if (event.key === DATA_KEY) {
      renderHome();
    }
  });
}
