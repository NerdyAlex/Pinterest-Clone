# PinIt

A Pinterest-style image board built with Django, Django REST Framework, JavaScript and Tailwind CSS 4.

![PinIt home page](screenshots/home.PNG)


## Features

- Upload pins with a title
- View a pin in a popup and download it
- Like pins
- Edit or delete your own pins
- Load more pins as you scroll

## Setup

You need Python and Node.js installed. These commands are for Windows.

```powershell
git clone https://github.com/NerdyAlex/Pinterest-Clone.git
cd Pinterest-Clone
py -m pip install -r requirements.txt
npm install
py manage.py migrate
npm run dev
```

Then open http://127.0.0.1:8000/home/

`npm run dev` builds the CSS, adds sample pins (up to 50, needs internet the first time) and starts the server.

To create an admin account:

```powershell
py manage.py createsuperuser
```