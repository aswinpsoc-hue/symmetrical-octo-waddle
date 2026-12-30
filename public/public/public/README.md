
# APIWatch 🚀

An open-source API monitoring platform that helps developers
monitor API availability, measure response times, and detect
service failures through a clean and modern dashboard.

![APIWatch](https://img.shields.io/badge/APIWatch-v1.0.0-777dff)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-green)
![License](https://img.shields.io/badge/License-MIT-blue)

## ✨ Features

- Monitor multiple API endpoints.
- Automatic API health checks every 60 seconds.
- Measure API response times.
- Detect failed HTTP requests.
- View online and offline API status.
- Manually trigger API health checks.
- View the last 50 monitoring results during runtime.
- Delete monitored endpoints.
- Responsive dark-themed dashboard.
- Local JSON-based persistence.

## 🛠️ Tech Stack

- HTML5
- CSS3
- JavaScript
- Node.js
- Fetch API
- JSON

## 📁 Project Structure

```text
apiwatch/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── data/
│   └── monitors.json
├── server.js
├── package.json
├── README.md
├── LICENSE
└── .gitignore
```

## 🚀 Getting Started

### Prerequisites

Install Node.js version 20 or later.

Check your installation:

```bash
node --version
npm --version
```

### Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/apiwatch.git
```

Navigate into the project:

```bash
cd apiwatch
```

Install dependencies:

```bash
npm install
```

There are no external npm dependencies.

### Run the application

```bash
npm start
```

Open your browser:

http://localhost:3000

## 📖 How to Use

1. Open the APIWatch dashboard.
2. Click "Add endpoint".
3. Enter an endpoint name.
4. Enter its HTTP or HTTPS URL.
5. Click "Start monitoring".
6. View its availability and response time.
7. Use "Check" to manually test an endpoint.

The monitoring engine automatically checks saved endpoints
every 60 seconds.

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/monitors | List monitors |
| POST | /api/monitors | Add a monitor |
| POST | /api/monitors/:id/check | Check an API |
| DELETE | /api/monitors/:id | Delete a monitor |

### Add a monitor

Example request:

```json
{
  "name": "Example API",
  "url": "https://example.com"
}
```

## ⚠️ Security and limitations

This is an early, self-hosted MVP.

- Do not expose an unauthenticated instance to the public internet.
- User-provided URLs need robust SSRF protection before public deployment.
- Monitoring currently uses GET requests.
- Monitoring history is held in memory and resets on restart.
- Monitor definitions and basic counters are stored in JSON.
- Checks run sequentially and use a 10-second timeout.

## 🤝 Contributing

Contributions are welcome!

1. Fork this repository.
2. Create a feature branch.
3. Make your changes.
4. Test your changes.
5. Submit a pull request.

Please keep contributions focused and include relevant tests.

## 🗺️ Roadmap

- [ ] User authentication
- [ ] Email notifications
- [ ] Telegram notifications
- [ ] Persistent monitoring history
- [ ] Uptime percentage charts
- [ ] Multiple monitoring intervals
- [ ] Response-body validation
- [ ] Docker support
- [ ] Public status pages

## 📄 License

This project is licensed under the MIT License.

See [LICENSE](LICENSE) for details.

---

Made with ❤️ for the developer community.
