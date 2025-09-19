'use strict';
const fetch = require('node-fetch');

// لتخزين likes لكل stock حسب IP (مبسط بدون DB)
const stockLikes = {};

module.exports = function(app) {
  app.route('/api/stock-prices')
    .get(async function(req, res) {
      let { stock, like } = req.query;
      const ip = req.ip; // نستخدم IP لتحديد Like

      if (!stock) return res.json({ error: 'Stock is required' });

      if (!Array.isArray(stock)) stock = [stock]; // لو سهم واحد نخليه مصفوفة
      const responseData = [];

      for (let s of stock) {
        s = s.toUpperCase();

        // تسجيل اللايك مع التحقق من IP
        if (like) {
          if (!stockLikes[s]) stockLikes[s] = {};
          if (!stockLikes[s][ip]) {
            stockLikes[s][ip] = true;
          }
        }

        // جلب السعر من الـ proxy
        const url = `https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${s}/quote`;
        const data = await fetch(url).then(r => r.json());

        // عدد اللايكات
        const likesCount = stockLikes[s] ? Object.keys(stockLikes[s]).length : 0;

        responseData.push({
          stock: s,
          price: data.latestPrice,
          likes: likesCount
        });
      }

      // لو سهمين، نحسب rel_likes
      if (responseData.length === 2) {
        const rel1 = responseData[0].likes - responseData[1].likes;
        const rel2 = responseData[1].likes - responseData[0].likes;

        responseData[0].rel_likes = rel1;
        responseData[1].rel_likes = rel2;

        delete responseData[0].likes;
        delete responseData[1].likes;

        res.json({ stockData: responseData });
      } else {
        res.json({ stockData: responseData[0] });
      }
    });
};
