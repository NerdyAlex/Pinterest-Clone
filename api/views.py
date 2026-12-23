from django.shortcuts import render
from django.http import JsonResponse
from .serializers import PinSerializer
from .serializers import TitlePinSerializer
from .models import Pin
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import render, get_object_or_404
from rest_framework.permissions import IsAuthenticated
from .serializers import PinSerializer, TitlePinSerializer


# Create your views here.


@api_view(["GET"])
def getUser(request):
    return Response({'username': request.user.username})


@api_view(["GET"])
def linkList(request):
    try:
        limit = max(1, int(request.query_params.get("limit", 20)))
    except ValueError:
        limit = 20

    pins = Pin.objects.all().order_by('-id')[:limit]
    serializer = PinSerializer(pins, many=True, context={"request": request})
    return Response(serializer.data)


@api_view(['POST'])
def create(request):
    serializer = PinSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save(author=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    

@api_view(['GET'])
def view(request, pk):
    pin = Pin.objects.get(id=pk)
    serializer = PinSerializer(pin, many=False, context={"request": request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete(request, pk):
    pin = get_object_or_404(Pin, id=pk)

    if pin.author != request.user:
        return Response({'error': 'Not your pin'}, status=status.HTTP_403_FORBIDDEN)

    pin.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def updatetitle(request, pk):
    pin = get_object_or_404(Pin, id=pk)

    if pin.author != request.user:
        return Response({'error': 'Not your pin'}, status=status.HTTP_403_FORBIDDEN)

    serializer = TitlePinSerializer(pin, data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)



@api_view(['POST'])
@permission_classes([IsAuthenticated])
def like(request, pk):
    pin = get_object_or_404(Pin, id=pk)

    if pin.likes.filter(id=request.user.id).exists():
        pin.likes.remove(request.user)
        liked = False
    else:
        pin.likes.add(request.user)
        liked = True

    return Response({'liked': liked, 'like_count': pin.likes.count()})




