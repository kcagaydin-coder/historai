FROM node:18-alpine

#time zone ayarı utc istanbul
RUN apk add --no-cache tzdata \
  && cp /usr/share/zoneinfo/Europe/Istanbul /etc/localtime \
  && echo "Europe/Istanbul" > /etc/timezone

# Ortam değişkeni
ENV TZ=Europe/Istanbul

# Çalışma dizinini ayarla
WORKDIR /app

# Bağımlılık dosyalarını kopyala
COPY package.json package-lock.json ./

# Bağımlılıkları yükle
RUN npm install

# Uygulama dosyalarını kopyala
COPY . .

# Port tanımla
EXPOSE 3000

# Uygulamayı başlat
CMD ["npm", "start"]
