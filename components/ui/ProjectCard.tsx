import { View, Text, TouchableOpacity, Image, Animated, Linking } from 'react-native';
import { useRef, useState } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

interface ProjectCardProps {
  project: {
    _id?: string;
    id?: string;
    title?: string;
    description?: string;
    link?: string;
    attachments?: { url: string }[];
  };
}

export function ProjectCard({ project }: ProjectCardProps) {
  const projectImage = project.attachments?.[0]?.url;
  const projectTitle = project.title || 'Project';
  const projectDescription = project.description || '';
  const projectLink = project.link;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [hovered, setHovered] = useState(false);

  const handleHoverIn = () => {
    setHovered(true);
    Animated.spring(scaleAnim, { toValue: 1.05, useNativeDriver: true, speed: 20 }).start();
  };

  const handleHoverOut = () => {
    setHovered(false);
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 20 }).start();
  };

  return (
    <Animated.View
      // @ts-ignore — web-only props
      onMouseEnter={handleHoverIn}
      onMouseLeave={handleHoverOut}
      style={{ transform: [{ scale: scaleAnim }] }}
      className={`rounded-2xl overflow-hidden bg-background border ${
        hovered ? 'border-brand-primary shadow-lg shadow-brand-primary' : 'border-border shadow-sm'
      }`}
    >
      {projectImage ? (
        <Image
          source={{ uri: projectImage }}
          className="w-full h-48 bg-background-secondary"
          resizeMode="cover"
        />
      ) : (
        <View className="w-full h-48 bg-background-secondary items-center justify-center">
          <MaterialIcons name="image" size={48} color="#9ca3af" />
        </View>
      )}
      <View className="p-4">
        <Text className="font-poppins text-h3 font-semibold text-text mb-2" numberOfLines={2}>
          {projectTitle}
        </Text>
        {projectDescription ? (
          <Text className="font-inter text-small text-text-muted mb-3" numberOfLines={3}>
            {projectDescription}
          </Text>
        ) : null}
        {projectLink ? (
          <TouchableOpacity
            onPress={() => Linking.openURL(projectLink)}
            className="btn-primary self-start flex-row items-center gap-1.5 py-2 px-3"
            activeOpacity={0.8}
          >
            <MaterialIcons name="open-in-new" size={16} color="white" />
            <Text className="btn-text-primary text-sm">Visit Project</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </Animated.View>
  );
}

export function ProjectSkeleton() {
  return (
    <View className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
      <View className="w-full h-48 bg-gray-200" />
      <View className="p-4">
        <View className="h-4 bg-gray-200 rounded mb-3 w-3/4" />
        <View className="h-3 bg-gray-200 rounded mb-2" />
        <View className="h-3 bg-gray-200 rounded w-2/3" />
      </View>
    </View>
  );
}
