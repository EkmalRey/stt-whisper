FROM python:3.10-slim

# Install system dependencies
RUN apt-get update && apt-get install -y \
    ffmpeg \
    git \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip and install setuptools
RUN pip install --no-cache-dir --upgrade pip setuptools

# Set working directory
WORKDIR /app

# Copy requirements first for better caching
COPY . .

# Install NumPy 1.x first to ensure compatibility
RUN pip install --no-cache-dir "numpy<2.0.0"

# Install PyTorch CPU version to avoid CUDA dependencies
RUN pip install --no-cache-dir torch==2.1.0+cpu -f https://download.pytorch.org/whl/torch_stable.html

# Install remaining Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Expose port
EXPOSE 8000

# Run the application
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
