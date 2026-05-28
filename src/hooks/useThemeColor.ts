import { Colors } from '../../constants/theme';
import { useAppTheme } from '../context/ThemeContext';

export function useThemeColor(
    props: { light?: string; dark?: string },
    colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
    const { activeTheme } = useAppTheme();
    const colorFromProps = props[activeTheme];

    if (colorFromProps) {
        return colorFromProps;
    } else {
        return Colors[activeTheme][colorName];
    }
}
