import { Stack } from 'expo-router';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ActionLabel from '../components/ActionLabel';
import TransactionCategoryPicker from '../components/TransactionCategoryPicker';
import { transactionFormStyles as formStyles } from '../components/TransactionFormFields';
import Colors from '../constants/colors';
import { useCaptureSession } from '../contexts/UpiCaptureContext';
import { REVIEW_CATEGORIES } from '../utils/smsParser';
import { reviewPendingBudget } from '../utils/sync';

export default function ReviewPaymentsScreen() {
    const { user, capture } = useCaptureSession();
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');

    async function review(item, edit) {
        if (!user || busy) return;
        Keyboard.dismiss();
        setBusy(item._id);
        setError('');
        try {
            await reviewPendingBudget(user, item, edit);
            capture.setItems(items => items.filter(row => row._id !== item._id));
        } catch {
            setError('Could not save your review. Try again when connected.');
        } finally {
            setBusy(null);
        }
    }

    return (
        <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
            <Stack.Screen options={{ title: 'Needs Verification' }} />
            <KeyboardAvoidingView style={styles.screen} behavior="padding">
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
                    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
                    {!!user && !capture.items.length && <Text style={styles.hint}>You are all caught up.</Text>}
                    {capture.items.map(item => <PendingRow key={item._id} item={item} onReview={review} busy={!!busy} />)}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

function PendingRow({ item, onReview, busy }) {
    const [title, setTitle] = useState(item.title);
    const [category, setCategory] = useState(REVIEW_CATEGORIES.includes(item.category) ? item.category : 'Other');
    const income = item.type === 'income';
    const disabled = busy || !title.trim();
    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.heading}>₹{Number(item.amount).toLocaleString('en-IN')}</Text>
                <Text style={[styles.badge, income ? styles.credit : styles.debit]}>{income ? 'Credit' : 'Debit'}</Text>
            </View>
            <Text style={formStyles.label}>Merchant name</Text>
            <TextInput accessibilityLabel="Merchant name" value={title} onChangeText={setTitle} maxLength={80}
                returnKeyType="done" style={formStyles.input} />
            <Text style={formStyles.label}>Category</Text>
            <TransactionCategoryPicker categories={REVIEW_CATEGORIES} value={category} onChange={setCategory}
                style={formStyles.category} />
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
                style={[formStyles.submit, disabled && formStyles.submitDisabled]}
                onPress={() => onReview(item, { title: title.trim(), category })} activeOpacity={0.8}>
                <ActionLabel style={formStyles.submitText}>Verify &amp; Add</ActionLabel>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: busy }}
                disabled={busy} style={[formStyles.cancel, busy && formStyles.submitDisabled]} onPress={() => onReview(item, null)}>
                <ActionLabel style={formStyles.cancelText}>Ignore</ActionLabel>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Colors.dark },
    content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 },
    heading: { color: Colors.accent, fontSize: 18, fontWeight: '700', flexShrink: 1 },
    hint: { color: Colors.secondary, marginBottom: 12, lineHeight: 20 },
    card: { padding: 14, marginBottom: 12, backgroundColor: Colors.card, borderRadius: 16, borderWidth: 1, borderColor: Colors.borderLight },
    badge: { backgroundColor: Colors.dark, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    credit: { color: Colors.green },
    debit: { color: Colors.red },
    error: { color: Colors.red, paddingVertical: 6 },
});

