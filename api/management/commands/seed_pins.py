import json
import random
from urllib.request import Request, urlopen

from django.contrib.auth.models import User
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand

from api.models import Pin


FAKE_NAMES = [
    "ada_snaps", "kofi_lens", "mia_pins", "tunde_art",
    "zara_views", "leo_frames", "ama_shots", "nina_draws",
]


def get_fake_users():
    """Create the fake users if they don't exist, then return them."""
    users = []
    for name in FAKE_NAMES:
        user, created = User.objects.get_or_create(username=name)
        if created:
            user.set_unusable_password()  # nobody can log in as them
            user.save()
        users.append(user)
    return users


def download(url):
    request = Request(url, headers={"User-Agent": "PinIt-dev"})
    with urlopen(request, timeout=30) as response:
        return response.read()


class Command(BaseCommand):
    help = "Create pins using random photos from Lorem Picsum"

    def add_arguments(self, parser):
        parser.add_argument("count", type=int, help="How many pins (1-100)")

    def handle(self, *args, **options):
        count = max(1, min(options["count"], 100))
        existing = Pin.objects.filter(author__username__in=FAKE_NAMES).count()
        count -= existing
        if count <= 0:
            self.stdout.write("Already have enough seed pins.")
            return

        users = get_fake_users()

        page = random.randint(1, 9)
        photos = json.loads(download(f"https://picsum.photos/v2/list?page={page}&limit={count}"))

        saved = 0
        for photo in photos:
            height = random.choice([400, 600, 800, 900])
            try:
                data = download(f"https://picsum.photos/id/{photo['id']}/600/{height}")
            except OSError as error:
                self.stderr.write(f"Skipped photo {photo['id']}: {error}")
                continue

            pin = Pin(title=f"Photo by {photo['author']}", author=random.choice(users))
            pin.image.save(f"picsum_{photo['id']}.jpg", ContentFile(data), save=True)
            saved += 1
            self.stdout.write(f"{saved}. {pin.title} (by {pin.author.username})")

        self.stdout.write(self.style.SUCCESS(f"Added {saved} pins"))