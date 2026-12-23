from rest_framework import serializers
from .models import Pin


class TitlePinSerializer(serializers.ModelSerializer):

    class Meta:
        model = Pin
        fields = ['title']



class PinSerializer(serializers.ModelSerializer):
    img_url = serializers.SerializerMethodField()
    author = serializers.StringRelatedField()
    like_count = serializers.IntegerField(source="likes.count", read_only=True)
    liked = serializers.SerializerMethodField()


    def get_liked(self, obj):
        return obj.likes.filter(id=self.context["request"].user.id).exists()

    class Meta:
        model = Pin
        exclude = ['likes']

   
    def get_img_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        else:
            return None
    




{
    "image": "http://127.0.0.1:8000/media/uploads/image.png",
    "title": "Hello again",
    "author": 2
}

{

    "image": "http://127.0.0.1:8000/media/madia/uploads/banner.jpg",
    "title": "Hello",
    "author": 1
}