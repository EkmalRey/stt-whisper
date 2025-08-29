# Whisper Transcription Service

A complete Docker-based solution for audio transcription and translation using OpenAI's Whisper model. This project provides a FastAPI backend service and a user-friendly web interface.

## 🚀 Features

- **Multiple Whisper Models**: Choose from tiny, base, small, medium, or large models
- **Dual Functionality**: Transcribe audio or translate to English
- **Multiple Output Formats**: 
  - Plain text
  - Full JSON with metadata
  - SRT subtitles with timestamps
  - Detailed segments with confidence scores
- **Model Caching**: Models are loaded once and cached in memory
- **User-Friendly Interface**: Clean, responsive web UI with real-time feedback
- **Docker Ready**: Complete containerization with docker-compose
- **Cloudflare Integration**: Ready for production deployment with tunnel support
- **Live Development**: Frontend changes reflected immediately without rebuilds

## 📁 Project Structure

```
whisper/
├── backend/
│   ├── app.py          # FastAPI backend service
│   ├── Dockerfile      # Backend container config
│   └── requirements.txt # Python dependencies
├── webapp/
│   ├── index.html      # Main web interface
│   ├── script.js       # Frontend JavaScript
│   ├── style.css       # UI styling
│   └── Dockerfile      # Frontend container config
├── whisper_models/     # Cached Whisper models
│   ├── base.pt
│   ├── medium.pt
│   ├── small.pt
│   └── tiny.pt
├── docker-compose.yml  # Multi-service orchestration
└── README.md
```

## 🛠️ Quick Start

### Prerequisites

- Docker and Docker Compose installed
- At least 4GB RAM (8GB+ recommended for larger models)
- Internet connection for initial model downloads

### 1. Clone and Build

```bash
# Clone or navigate to the whisper project directory
cd /path/to/whisper

# Build and start all services
docker-compose up --build

# Or run in detached mode (runs in background)
docker-compose up -d --build
```

### 2. Access the Services

- **Web Interface**: http://localhost:5005
- **API Documentation**: http://localhost:5004/docs
- **API Health Check**: http://localhost:5004

### 3. Upload and Transcribe

1. Open http://localhost:5005 in your browser
2. Upload an audio or video file (supports common formats)
3. Select your preferred model size, task, and output format
4. Click "Transcribe" and wait for results

### 4. Production Access (if Cloudflare tunnel is configured)

- **Public Web Interface**: https://whisper.ekmalrey.studio

## 🔧 API Usage

### Endpoints

#### `GET /` - Health Check
```bash
curl http://localhost:5004/
```

#### `GET /models` - Available Models
```bash
curl http://localhost:5004/models
```

#### `POST /transcribe` - Transcribe Audio

```bash
curl -X POST "http://localhost:5004/transcribe" \
     -F "file=@your-audio.mp3" \
     -F "model_size=base" \
     -F "task=transcribe" \
     -F "output=json"
```

### Parameters

| Parameter | Type | Options | Default | Description |
|-----------|------|---------|---------|-------------|
| `file` | File | Audio/Video | Required | File to transcribe |
| `model_size` | String | tiny, base, small, medium, large | base | Whisper model size |
| `task` | String | transcribe, translate | transcribe | Task type |
| `output` | String | json, text, srt, detailed | json | Output format |

### Model Sizes

| Model | Size | Speed | Quality | Use Case |
|-------|------|-------|---------|----------|
| tiny | ~39 MB | Fastest | Basic | Quick drafts, testing |
| base | ~74 MB | Fast | Good | General use, balanced |
| small | ~244 MB | Medium | Better | Higher quality needs |
| medium | ~769 MB | Slow | High | Professional use |
| large | ~1550 MB | Slowest | Best | Maximum accuracy |

## 📋 Output Formats

### Text Format
Plain transcript text.

### JSON Format
Complete Whisper output with metadata:
```json
{
  "text": "Full transcript...",
  "segments": [...],
  "language": "en",
  "model_size": "base",
  "task": "transcribe",
  "filename": "audio.mp3"
}
```

### SRT Format
Standard subtitle format:
```
1
00:00:00,000 --> 00:00:03,000
First subtitle text

2
00:00:03,000 --> 00:00:06,000
Second subtitle text
```

### Detailed Format
Segments with timestamps and confidence scores:
```json
{
  "text": "Full transcript...",
  "segments": [
    {
      "start": 0.0,
      "end": 3.0,
      "duration": 3.0,
      "text": "Segment text",
      "avg_logprob": -0.5,
      "no_speech_prob": 0.1
    }
  ],
  "segment_count": 10
}
```

## 🔧 Configuration

### Environment Variables

You can modify the docker-compose.yml to add environment variables:

```yaml
services:
  whisper-api:
    environment:
      - PYTHONUNBUFFERED=1
      - WHISPER_CACHE_DIR=/root/.cache/whisper
      - MAX_FILE_SIZE=100MB
    ports:
      - "5004:8000"  # API port
    volumes:
      - ./whisper_models:/root/.cache/whisper  # Model cache directory
```

### Port Configuration

- **Backend API**: Port 5004 (maps to container port 8000)
- **Frontend Web App**: Port 5005 (maps to container port 80)

### Model Caching

Whisper models are cached in the `./whisper_models/` directory to avoid re-downloading on container restarts.

## 🚀 Production Deployment

### Cloudflare Tunnel Integration

This project includes Cloudflare tunnel labels for automatic public access:

```yaml
labels:
  - "cloudflare.tunnel.enable=true"
  - "cloudflare.tunnel.hostname=whisper.ekmalrey.studio"
```

### Resource Requirements

- **Minimum**: 4GB RAM, 2 CPU cores
- **Recommended**: 8GB+ RAM, 4+ CPU cores  
- **Storage**: 2GB+ for models (cached in `whisper_models/` volume)

### Security Considerations

1. **File Upload Limits**: Configure nginx to limit file upload sizes
2. **CORS**: Modify CORS settings in app.py for production domains
3. **Rate Limiting**: Implement rate limiting for the API
4. **HTTPS**: Cloudflare tunnel provides automatic SSL certificates

### Performance Optimization

1. **Model Preloading**: Models are cached in memory after first use
2. **GPU Support**: Use CUDA-enabled Docker images for GPU acceleration
3. **Load Balancing**: Run multiple API instances behind a load balancer
4. **Persistent Storage**: Whisper models are cached in mounted volume

### Running in Production

```bash
# Run services in detached mode with restart policies
docker-compose up -d

# View logs
docker-compose logs -f

# Update and restart
docker-compose pull
docker-compose up -d --force-recreate
```

## 🐛 Troubleshooting

### Common Issues

1. **Out of Memory**: Use smaller models or increase RAM
2. **Slow Transcription**: Use smaller models or add GPU support
3. **Connection Refused**: Ensure backend is running on port 5004
4. **File Upload Fails**: Check file size and format compatibility
5. **CORS Issues**: Backend allows all origins by default for development
6. **Backend Dies When Closing VS Code**: Use detached mode to prevent this

### Backend Process Management

If your backend dies when closing VS Code, you're likely running it as a foreground process. Use these solutions:

```bash
# Solution 1: Use detached mode (recommended)
docker-compose up -d

# Solution 2: Use nohup for direct Python execution
cd backend
nohup python app.py &

# Solution 3: Use tmux/screen for persistent sessions
tmux new-session -d -s whisper-backend
tmux send-keys -t whisper-backend "cd /home/ekmalrey/docker/whisper && docker-compose up" Enter

# Check if services are running
docker-compose ps
```

### Logs

```bash
# View all logs
docker-compose logs

# View specific service logs
docker-compose logs whisper-api
docker-compose logs webapp

# Follow logs in real-time
docker-compose logs -f
```

### Health Checks

```bash
# Check if services are running
docker-compose ps

# Test API health
curl http://localhost:5004/

# Test webapp
curl http://localhost:5005/
```

## 📝 Development

### Local Development

```bash
# Backend only (for development)
cd backend
pip install -r requirements.txt
python app.py  # Runs on port 8000

# Frontend only (serve with any static server)
cd webapp
python -m http.server 5005
# or
npx serve -p 5005
```

### Live Development

The webapp supports live development - changes to HTML, CSS, and JavaScript files are reflected immediately without rebuilding containers:

```bash
# Start services
docker-compose up -d

# Edit files in webapp/ directory
# Changes are automatically reflected in http://localhost:5005
```

### Adding Features

1. **New Output Formats**: Modify the `generate_*` functions in app.py
2. **Audio Processing**: Add preprocessing with ffmpeg
3. **Batch Processing**: Implement multiple file upload
4. **Authentication**: Add user management and API keys

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 🙏 Acknowledgments

- OpenAI for the Whisper model
- FastAPI for the excellent web framework
- The Docker community for containerization best practices
