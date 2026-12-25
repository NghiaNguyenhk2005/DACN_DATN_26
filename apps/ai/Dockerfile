# Dịch vụ AI nội bộ; dùng qua docker-compose.ai.yml. torch bản CPU để image nhỏ hơn bản CUDA.
FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1
WORKDIR /srv
COPY constraints.txt .
RUN pip install --index-url https://download.pytorch.org/whl/cpu torch \
 && pip install -c constraints.txt "fastapi>=0.115" "uvicorn>=0.30" "sentence-transformers>=3.0" "numpy>=1.26"
COPY app ./app
RUN useradd --create-home ai && mkdir -p /models && chown ai /models
USER ai
EXPOSE 8000
CMD ["uvicorn", "app.main:app_factory", "--factory", "--host", "0.0.0.0", "--port", "8000"]
