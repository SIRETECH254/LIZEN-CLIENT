import { TouchableOpacity, Linking, Platform, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const WHATSAPP_NUMBER = '254111202895';

export default function WhatsAppButton() {
  const handlePress = () => {
    const url =
      Platform.OS === 'web'
        ? `https://wa.me/${WHATSAPP_NUMBER}`
        : `whatsapp://send?phone=${WHATSAPP_NUMBER}`;

    Linking.canOpenURL(url).then((supported) => {
      if (supported || Platform.OS === 'web') {
        Linking.openURL(url);
      }
    });
  };

  return (
    <View className="absolute bottom-7 right-5 z-50">
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        className="w-14 h-14 rounded-full bg-[#25D366] items-center justify-center shadow-lg elevation-8"
      >
        <Ionicons name="logo-whatsapp" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}
