# Task 16: Student Marks Analyzer
# Accept marks for N students. Marks >= 40 means Pass.
# Display total passes and failures.

n = int(input("Enter number of students: "))

passed = 0
failed = 0

i = 1
while i <= n:
    marks = int(input("Enter marks: "))
    if marks >= 40:
        passed += 1
    else:
        failed += 1
    i += 1

print("Passed students:", passed)
print("Failed students:", failed)
