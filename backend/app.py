import os
import tempfile
from typing import Dict, Any, Optional
import whisper
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import json

app = FastAPI(title="Whisper Transcription Service", version="1.0.0")

# Add CORS middleware to allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Cache for loaded models to avoid reloading
model_cache: Dict[str, Any] = {}

def load_model(model_size: str):
    """Load and cache Whisper model"""
    if model_size not in model_cache:
        print(f"Loading Whisper model: {model_size}")
        model_cache[model_size] = whisper.load_model(model_size)
    return model_cache[model_size]

def format_timestamp(seconds: float) -> str:
    """Format timestamp in HH:MM:SS,ms format for SRT"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    milliseconds = int((seconds % 1) * 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{milliseconds:03d}"

def generate_srt(segments) -> str:
    """Generate SRT format from Whisper segments"""
    srt_content = ""
    for i, segment in enumerate(segments, 1):
        start_time = format_timestamp(segment['start'])
        end_time = format_timestamp(segment['end'])
        text = segment['text'].strip()
        
        srt_content += f"{i}\n"
        srt_content += f"{start_time} --> {end_time}\n"
        srt_content += f"{text}\n\n"
    
    return srt_content

def generate_detailed(segments) -> list:
    """Generate detailed output with timestamps and confidence scores"""
    detailed_segments = []
    for segment in segments:
        detailed_segment = {
            "start": segment['start'],
            "end": segment['end'],
            "duration": segment['end'] - segment['start'],
            "text": segment['text'].strip(),
            "tokens": segment.get('tokens', []),
            "temperature": segment.get('temperature', 0.0),
            "avg_logprob": segment.get('avg_logprob', 0.0),
            "compression_ratio": segment.get('compression_ratio', 0.0),
            "no_speech_prob": segment.get('no_speech_prob', 0.0)
        }
        detailed_segments.append(detailed_segment)
    
    return detailed_segments

@app.get("/")
async def root():
    """Health check endpoint"""
    return {"message": "Whisper Transcription Service is running", "status": "healthy"}

@app.get("/models")
async def get_available_models():
    """Get list of available Whisper models"""
    return {
        "models": ["tiny", "base", "small", "medium", "large"],
        "description": {
            "tiny": "Fastest, least accurate (~39 MB)",
            "base": "Good balance (~74 MB)",
            "small": "Better accuracy (~244 MB)",
            "medium": "High accuracy (~769 MB)",
            "large": "Best accuracy (~1550 MB)"
        }
    }

@app.get("/models/downloaded")
async def get_downloaded_models():
    """Get list of already downloaded Whisper models"""
    import os
    
    # Default Whisper cache directory
    cache_dir = os.path.expanduser("~/.cache/whisper")
    downloaded_models = []
    
    if os.path.exists(cache_dir):
        # Check for model files in the cache directory
        model_files = {
            "tiny": "tiny.pt",
            "base": "base.pt", 
            "small": "small.pt",
            "medium": "medium.pt",
            "large": "large-v2.pt"  # Latest large model
        }
        
        for model_name, filename in model_files.items():
            model_path = os.path.join(cache_dir, filename)
            if os.path.exists(model_path):
                file_size = os.path.getsize(model_path)
                downloaded_models.append({
                    "name": model_name,
                    "filename": filename,
                    "size_bytes": file_size,
                    "size_mb": round(file_size / (1024 * 1024), 1)
                })
    
    # Also include models that are currently loaded in memory
    loaded_models = list(model_cache.keys())
    
    return {
        "downloaded_models": downloaded_models,
        "loaded_models": loaded_models,
        "cache_directory": cache_dir
    }

@app.post("/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    model_size: str = Form("base"),
    task: str = Form("transcribe"),
    output: str = Form("json")
):
    """
    Transcribe audio file using Whisper
    
    Args:
        file: Audio file to transcribe
        model_size: Whisper model size (tiny|base|small|medium|large)
        task: Task type (transcribe|translate)
        output: Output format (json|text|srt|detailed)
    
    Returns:
        Transcription result in requested format
    """
    
    # Validate inputs
    valid_models = ["tiny", "base", "small", "medium", "large"]
    valid_tasks = ["transcribe", "translate"]
    valid_outputs = ["json", "text", "srt", "detailed"]
    
    if model_size not in valid_models:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid model_size. Must be one of: {', '.join(valid_models)}"
        )
    
    if task not in valid_tasks:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid task. Must be one of: {', '.join(valid_tasks)}"
        )
    
    if output not in valid_outputs:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid output format. Must be one of: {', '.join(valid_outputs)}"
        )
    
    # Check if file is provided
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    try:
        # Save uploaded file to temporary location
        with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as temp_file:
            content = await file.read()
            temp_file.write(content)
            temp_file_path = temp_file.name
        
        # Load the model
        model = load_model(model_size)
        
        # Transcribe the audio
        print(f"Transcribing {file.filename} with model {model_size}, task: {task}")
        result = model.transcribe(temp_file_path, task=task)
        
        # Clean up temporary file
        os.unlink(temp_file_path)
        
        # Format output based on requested format
        if output == "json":
            # Return full Whisper output
            response_data = {
                "text": result["text"],
                "segments": result["segments"],
                "language": result["language"],
                "model_size": model_size,
                "task": task,
                "filename": file.filename
            }
            return JSONResponse(content=response_data)
        
        elif output == "text":
            # Return plain text transcript
            return JSONResponse(content={
                "text": result["text"].strip(),
                "language": result["language"],
                "model_size": model_size,
                "task": task,
                "filename": file.filename
            })
        
        elif output == "srt":
            # Return SRT format
            srt_content = generate_srt(result["segments"])
            return JSONResponse(content={
                "srt": srt_content,
                "language": result["language"],
                "model_size": model_size,
                "task": task,
                "filename": file.filename
            })
        
        elif output == "detailed":
            # Return detailed segments with timestamps and confidence scores
            detailed_segments = generate_detailed(result["segments"])
            return JSONResponse(content={
                "text": result["text"],
                "segments": detailed_segments,
                "language": result["language"],
                "model_size": model_size,
                "task": task,
                "filename": file.filename,
                "segment_count": len(detailed_segments)
            })
    
    except Exception as e:
        # Clean up temp file if it exists
        if 'temp_file_path' in locals():
            try:
                os.unlink(temp_file_path)
            except:
                pass
        
        print(f"Error processing {file.filename}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing audio file: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
