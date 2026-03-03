from fastapi import FastAPI, Request, Form
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
import tensorflow as tf
import numpy as np
import pickle
from tensorflow.keras.preprocessing.sequence import pad_sequences
import os

app = FastAPI(title="Sentiment Analysis with LSTM Models")

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# Load models and tokenizer
MAX_SEQUENCE_LENGTH = 50

# Load tokenizer
with open('models/tokenizer.pickle', 'rb') as handle:
    tokenizer = pickle.load(handle)

# Load label encoder
with open('models/label_encoder.pickle', 'rb') as handle:
    label_encoder = pickle.load(handle)

# Load models
simple_model = tf.keras.models.load_model('models/simple_lstm_model.h5')
bidirectional_model = tf.keras.models.load_model('models/bidirectional_lstm_model.h5')
tokenizer=tf.keras.models.load_model('models/tokenizer.pickle')

# Model versions
MODEL_VERSIONS = {
    'simple': {'name': 'Simple LSTM (v1.0)', 'model': simple_model},
    'bidirectional': {'name': 'Bidirectional LSTM (v2.0)', 'model': bidirectional_model}
}

def predict_sentiment(text, model_key='simple'):
    """Predict sentiment for given text using specified model"""
    # Preprocess text
    sequence = tokenizer.texts_to_sequences([text])
    padded = pad_sequences(sequence, maxlen=MAX_SEQUENCE_LENGTH, padding='post', truncating='post')
    
    # Get prediction
    model = MODEL_VERSIONS[model_key]['model']
    prediction = model.predict(padded, verbose=0)[0]
    
    # Get class and confidence
    predicted_class_idx = np.argmax(prediction)
    confidence = float(prediction[predicted_class_idx])
    predicted_class = label_encoder.inverse_transform([predicted_class_idx])[0]
    
    # Get all probabilities
    probabilities = {}
    for i, class_name in enumerate(label_encoder.classes_):
        probabilities[class_name] = float(prediction[i])
    
    return {
        'sentiment': predicted_class,
        'confidence': confidence,
        'probabilities': probabilities
    }

@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(
        "index.html", 
        {
            "request": request, 
            "model_versions": list(MODEL_VERSIONS.keys()),
            "model_names": [v['name'] for v in MODEL_VERSIONS.values()]
        }
    )

@app.post("/analyze")
async def analyze_sentiment(
    text: str = Form(...),
    model_version: str = Form('simple')
):
    """Analyze sentiment of provided text"""
    try:
        result = predict_sentiment(text, model_version)
        
        # Get sentiment color
        sentiment_colors = {
            'Positive': '#28a745',
            'Negative': '#dc3545',
            'Neutral': '#ffc107',
            'Sarcastic': '#17a2b8'
        }
        
        return JSONResponse({
            'success': True,
            'text': text,
            'sentiment': result['sentiment'],
            'confidence': f"{result['confidence']*100:.2f}%",
            'color': sentiment_colors.get(result['sentiment'], '#6c757d'),
            'probabilities': result['probabilities'],
            'model_used': MODEL_VERSIONS[model_version]['name']
        })
    except Exception as e:
        return JSONResponse({
            'success': False,
            'error': str(e)
        })

@app.get("/model-info")
async def model_info():
    """Get information about available models"""
    return JSONResponse({
        'models': [
            {
                'key': key,
                'name': info['name'],
                'type': 'Simple LSTM' if key == 'simple' else 'Bidirectional LSTM'
            }
            for key, info in MODEL_VERSIONS.items()
        ]
    })

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)