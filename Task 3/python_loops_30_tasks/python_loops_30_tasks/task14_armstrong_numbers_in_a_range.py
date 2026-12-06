# Task 14: Armstrong Numbers in a Range
# Accept a range and print all Armstrong numbers within that range.

start = int(input("Enter start: "))
end = int(input("Enter end: "))

print("Armstrong numbers:")
for num in range(start, end + 1):
    temp = num
    digit_sum = 0
    num_digits = len(str(num))
    while temp > 0:
        digit = temp % 10
        digit_sum += digit ** num_digits
        temp = temp // 10
    if digit_sum == num:
        print(num, end=" ")
print()
