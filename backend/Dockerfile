# Node.js tabanlı bir imaj kullan
FROM node:18-alpine

# Timezone ayarla (tzdata KALICI)
RUN apk add --no-cache tzdata \
  && cp /usr/share/zoneinfo/Europe/Istanbul /etc/localtime \
  && echo "Europe/Istanbul" > /etc/timezone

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
EXPOSE 5001

# Uygulamayı başlat
CMD ["npm", "run", "start"]
