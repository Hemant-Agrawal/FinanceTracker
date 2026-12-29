FROM python:3.15-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev
COPY requirements.txt drop_video.py ./
# Only files with a known fingerprint, and no code of a package runs while installing.
RUN pip install --no-cache-dir --no-compile --require-hashes --only-binary :all: --target /libraries -r requirements.txt \
  && python drop_video.py /libraries

FROM python:3.15-slim
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/* \
  # Not needed to run, and one thing less to keep safe.
  && pip uninstall -y pip && useradd --uid 1000 --no-create-home app
WORKDIR /app
ENV PYTHONPATH=/libraries PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 HOME=/tmp
# A small file can hold a picture that would fill the memory, so OpenCV refuses more points than this.
ENV OPENCV_IO_MAX_IMAGE_PIXELS=20000000
COPY --from=build /libraries /libraries
COPY server.py test_server.py ./
USER app
EXPOSE 3003
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
  CMD python -c "from urllib.request import urlopen; urlopen('http://127.0.0.1:3003/ping', timeout=4)" || exit 1
CMD ["python", "server.py"]
