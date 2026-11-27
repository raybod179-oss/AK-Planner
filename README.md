# AK Planner

پلنر روزانه فارسی با تقویم شمسی؛ تمام داده‌ها فقط در مرورگر کاربر (localStorage) ذخیره می‌شود.

بخش‌ها: امروز، هفته، عادت‌ها، اهداف، آمار · پوسته‌ی تیره · پشتیبان‌گیری JSON · PWA

## ساختار

```
index.html
sw.js                    service worker (آفلاین)
manifest.webmanifest
css/style.css
js/jalali.js             تبدیل میلادی به شمسی
js/app.js                منطق برنامه
fonts/                   Peyda, Fira Code, Font Awesome Solid
assets/icons/
```

## اجرا

چون service worker و manifest مسیر `/` را فرض می‌کنند، پروژه باید از ریشه‌ی یک دامنه سرو شود:

```
npx serve .
```

ساخته‌شده توسط رایبد اکبرلو · [Rayvo Learn](https://rayvolearn.vercel.app/)
